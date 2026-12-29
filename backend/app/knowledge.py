"""Versioned, fictional knowledge for the educational demonstration only."""
RELEASE_ID = "synthetic-kb-1"
ENGINE_VERSION = "synthetic-engine-1"
SOURCE_ID = "synthetic-rulebook"
SOURCE = {
    "sourceId": SOURCE_ID, "title": "Medical Opus synthetic rulebook (not a clinical source)",
    "publisher": "Medical Opus project", "year": None, "locator": "knowledge.py", "url": None,
}
CATALOGUE = [
    {"conditionId": "dengue", "label": "Dengue"},
    {"conditionId": "malaria", "label": "Malaria"},
    {"conditionId": "scrub-typhus", "label": "Scrub typhus"},
    {"conditionId": "enteric-fever", "label": "Enteric fever (Typhi and Paratyphi)"},
    {"conditionId": "leptospirosis", "label": "Leptospirosis"},
    {"conditionId": "chikungunya", "label": "Chikungunya"},
    {"conditionId": "influenza", "label": "Influenza"},
    {"conditionId": "covid-19", "label": "COVID-19"},
]
SAFETY_IDS = ("sample.sign-1", "sample.sign-2")
FINDINGS = {
    "sample.sign-1": "Sample danger sign 1",
    "sample.sign-2": "Sample danger sign 2",
    "sample.finding-1": "Sample finding 1",
    "sample.finding-2": "Sample finding 2",
    "sample.finding-3": "Sample finding 3",
    "sample.finding-4": "Sample finding 4",
}
# These relationships are made up for testing software; they do not describe diseases.
RULES = (
    {"conditionId": "sample.a", "label": "Synthetic Condition A",
     "expected": {"sample.finding-1": "present", "sample.finding-2": "present"}},
    {"conditionId": "sample.b", "label": "Synthetic Condition B",
     "expected": {"sample.finding-1": "absent", "sample.finding-3": "present"}},
    {"conditionId": "sample.c", "label": "Synthetic Condition C",
     "expected": {"sample.finding-2": "absent", "sample.finding-4": "present"}},
)
