from app.models.document import Document


def access_scope_for(user) -> str:
    """Return the document visibility scope accessible to the given user."""
    return "admin" if user.role == "admin" else "all"


def visible_to(user):
    rules = [Document.company_id == user.company_id]
    if user.role != "admin":
        rules.append(Document.visibility == "all")
    return rules