from __future__ import annotations

import sqlite3
from pathlib import Path

from .models import Simulation


class SimulationStore:
    def __init__(self, path: str):
        self.path = path
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        self._initialize()

    def _connect(self) -> sqlite3.Connection:
        connection = sqlite3.connect(self.path, check_same_thread=False)
        connection.row_factory = sqlite3.Row
        return connection

    def _initialize(self) -> None:
        with self._connect() as connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS simulations (
                    id TEXT PRIMARY KEY,
                    status TEXT NOT NULL,
                    payload TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
                """
            )

    def save(self, simulation: Simulation) -> None:
        with self._connect() as connection:
            connection.execute(
                """
                INSERT INTO simulations (id, status, payload, updated_at)
                VALUES (?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    status = excluded.status,
                    payload = excluded.payload,
                    updated_at = excluded.updated_at
                """,
                (
                    simulation.id,
                    simulation.status.value,
                    simulation.model_dump_json(),
                    simulation.updated_at,
                ),
            )

    def get(self, simulation_id: str) -> Simulation | None:
        with self._connect() as connection:
            row = connection.execute(
                "SELECT payload FROM simulations WHERE id = ?", (simulation_id,)
            ).fetchone()
        return Simulation.model_validate_json(row["payload"]) if row else None
