from app.models.document import Document


def visible_to(user):
    rules = [Document.company_id == user.company_id]
    if user.role != "admin":
        rules.append(Document.visibility == "all")
    return rules