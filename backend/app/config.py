from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=("../.env", ".env"), extra="ignore")

    nvidia_api_key: str = ""
    nvidia_base_url: str = "https://integrate.api.nvidia.com/v1"
    nvidia_model: str = "nvidia/llama-3.3-nemotron-super-49b-v1.5"
    firecrawl_api_key: str = ""
    firecrawl_base_url: str = "https://api.firecrawl.dev/v2"
    firecrawl_max_sources: int = 15
    research_timeout_seconds: float = 40
    database_path: str = "./boardroom.db"
    use_nim: bool = True
    nim_timeout_seconds: float = 90

    @property
    def evidence_path(self) -> Path:
        return Path(__file__).parent / "data" / "evidence_v1.json"


settings = Settings()
