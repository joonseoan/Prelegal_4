CREDS = {"email": "casey@example.com", "password": "correct horse"}


def test_signup_creates_user(client):
    response = client.post("/auth/signup", json=CREDS)
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == CREDS["email"]
    assert isinstance(body["id"], int)


def test_signup_rejects_duplicate_email(client):
    client.post("/auth/signup", json=CREDS)
    response = client.post("/auth/signup", json=CREDS)
    assert response.status_code == 409


def test_signup_rejects_short_password(client):
    response = client.post(
        "/auth/signup", json={"email": "a@b.com", "password": "short"}
    )
    assert response.status_code == 422


def test_signin_succeeds_with_correct_password(client):
    client.post("/auth/signup", json=CREDS)
    response = client.post("/auth/signin", json=CREDS)
    assert response.status_code == 200
    assert response.json()["email"] == CREDS["email"]


def test_signin_rejects_wrong_password(client):
    client.post("/auth/signup", json=CREDS)
    response = client.post(
        "/auth/signin", json={"email": CREDS["email"], "password": "wrong password"}
    )
    assert response.status_code == 401


def test_signin_rejects_unknown_email(client):
    response = client.post("/auth/signin", json=CREDS)
    assert response.status_code == 401


def test_email_is_case_insensitive(client):
    client.post(
        "/auth/signup",
        json={"email": "Casey@Example.com", "password": CREDS["password"]},
    )
    dup = client.post(
        "/auth/signup",
        json={"email": "casey@example.com", "password": CREDS["password"]},
    )
    assert dup.status_code == 409

    signin = client.post(
        "/auth/signin",
        json={"email": "  CASEY@EXAMPLE.COM  ", "password": CREDS["password"]},
    )
    assert signin.status_code == 200
    assert signin.json()["email"] == "casey@example.com"
