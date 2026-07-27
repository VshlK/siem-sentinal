from store import DataStore


def test_datastore_seeding():
    """Ensure the in-memory DataStore seeds expected sources, rules, and incidents."""
    store = DataStore()

    # Sources seeded as dicts via get_sources()
    sources = store.get_sources()
    source_names = [s.get("name") for s in sources]
    assert "firewall-01" in source_names
    assert "db-server-pg" in source_names

    # Rules seeded as Rule objects
    rules = store.get_all_rules()
    assert any(r.name == "SSH Brute Force" for r in rules)
    assert any(r.name == "SQL Injection Attempt" for r in rules)

    # Incidents seeded and retrievable
    inc = store.get_incident("INC-001")
    assert inc is not None
    assert "SSH Brute Force" in inc.title
