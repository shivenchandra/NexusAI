from datetime import datetime, timedelta, timezone
import json
import sys
from pathlib import Path
from types import SimpleNamespace
import unittest
from unittest.mock import MagicMock, patch

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.api.ask import AskRequest, _generate_answer, ask
from app.models.semantic_cache import SemanticCache
from app.services.access import access_scope_for, normalize_allowed_roles
from app.services.semantic_cache import (
    find_cached_answer,
    invalidate_company_cache,
    store_cached_answer,
)


class SemanticCacheTests(unittest.TestCase):
    def setUp(self):
        self.admin = SimpleNamespace(id=1, company_id=10, role="admin")
        self.member = SimpleNamespace(id=2, company_id=10, role="member")

    def test_access_scope_for_roles(self):
        self.assertEqual(access_scope_for(self.admin), "admin")
        self.assertEqual(access_scope_for(self.member), "member")
        finance = SimpleNamespace(id=3, company_id=10, role="Finance")
        self.assertEqual(access_scope_for(finance), "finance")
        self.assertEqual(normalize_allowed_roles("Finance, manager, finance"), ",finance,manager,")

    def test_find_cached_answer_hit_increments_counter(self):
        entry = SemanticCache(
            id=5,
            company_id=10,
            access_scope="member",
            top_k=4,
            question="What is the phone policy?",
            question_embedding=[0.1] * 384,
            answer="Phones must be silent [1].",
            sources_json=json.dumps([{"ref": 1, "document_id": 7}]),
            hit_count=0,
            expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
        )
        db = MagicMock()
        db.execute.return_value.first.return_value = (entry, 0.05)  # similarity = 0.95

        result = find_cached_answer(db, self.member, [0.1] * 384, top_k=4)

        self.assertIsNotNone(result)
        matched_entry, similarity = result
        self.assertIs(matched_entry, entry)
        self.assertEqual(similarity, 0.95)
        self.assertEqual(entry.hit_count, 1)
        self.assertIsNotNone(entry.last_hit_at)

    def test_find_cached_answer_below_threshold_returns_none(self):
        entry = SemanticCache(
            id=6,
            company_id=10,
            access_scope="all",
            top_k=4,
            question="Unrelated question",
            question_embedding=[0.1] * 384,
            answer="Old answer",
            sources_json="[]",
            hit_count=0,
            expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
        )
        db = MagicMock()
        db.execute.return_value.first.return_value = (entry, 0.40)  # similarity = 0.60

        result = find_cached_answer(db, self.member, [0.1] * 384, top_k=4)

        self.assertIsNone(result)
        self.assertEqual(entry.hit_count, 0)

    def test_store_cached_answer_records_scope_and_ttl(self):
        db = MagicMock()
        sources = [{"ref": 1, "document_id": 3, "filename": "policy.pdf"}]

        store_cached_answer(
            db,
            self.admin,
            "What is the leave policy?",
            [0.2] * 384,
            top_k=4,
            answer="20 days [1].",
            sources=sources,
        )

        db.add.assert_called_once()
        saved = db.add.call_args[0][0]
        self.assertIsInstance(saved, SemanticCache)
        self.assertEqual(saved.company_id, 10)
        self.assertEqual(saved.access_scope, "admin")
        self.assertEqual(saved.top_k, 4)
        self.assertEqual(json.loads(saved.sources_json), sources)
        self.assertGreater(saved.expires_at, datetime.now(timezone.utc))

    def test_invalidate_company_cache_returns_deleted_count(self):
        db = MagicMock()
        db.execute.return_value.rowcount = 3

        deleted = invalidate_company_cache(db, company_id=10)

        self.assertEqual(deleted, 3)
        db.execute.assert_called_once()

    @patch("app.api.ask.add_log")
    @patch("app.api.ask.find_cached_answer")
    @patch("app.api.ask.embed_query", return_value=[0.1] * 384)
    @patch("app.api.ask.genai.Client")
    @patch("app.api.ask.llm_settings")
    def test_ask_returns_cached_response_without_calling_llm(
        self, mock_settings, mock_genai_client, _mock_embed, mock_find_cache, mock_add_log
    ):
        mock_settings.GEMINI_API_KEY = "test-key"
        entry = SimpleNamespace(
            answer="Cached answer [1].",
            sources_json=json.dumps([{"ref": 1, "document_id": 9, "filename": "a.pdf"}]),
        )
        mock_find_cache.return_value = (entry, 0.96)
        db = MagicMock()

        resp = ask(AskRequest(question="Phone policy?", top_k=4), db=db, user=self.member)

        mock_genai_client.assert_not_called()
        mock_add_log.assert_called_once_with(db, self.member, "ask_cached", "Phone policy?", [9])
        db.commit.assert_called_once()
        self.assertTrue(resp["cached"])
        self.assertEqual(resp["cache_similarity"], 0.96)
        self.assertEqual(resp["answer"], "Cached answer [1].")
        self.assertEqual(resp["sources"], [{"ref": 1, "document_id": 9, "filename": "a.pdf"}])

    @patch("app.api.ask.time.sleep")
    @patch("app.api.ask.genai.Client")
    def test_generate_answer_retries_on_transient_high_demand(self, mock_client_cls, mock_sleep):
        mock_models = mock_client_cls.return_value.models
        mock_models.generate_content.side_effect = [
            RuntimeError("503 UNAVAILABLE: high demand"),
            SimpleNamespace(text="Recovered answer"),
        ]

        result = _generate_answer("prompt")

        self.assertEqual(result, "Recovered answer")
        self.assertEqual(mock_models.generate_content.call_count, 2)
        mock_sleep.assert_called_once_with(1.0)


if __name__ == "__main__":
    unittest.main()
