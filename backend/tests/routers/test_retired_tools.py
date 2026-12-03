from fastapi.testclient import TestClient


def test_retired_social_pipeline_is_unavailable(client: TestClient) -> None:
    for method in ('GET', 'POST'):
        response = client.request(method, '/api/tools/social-media-pipeline')
        assert response.status_code == 404
