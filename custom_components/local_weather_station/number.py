"""Configuration numbers: altitude and history depth."""

from __future__ import annotations

from dataclasses import dataclass

from homeassistant.components.number import NumberEntity, NumberEntityDescription, NumberMode
from homeassistant.const import EntityCategory, UnitOfLength, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import (
    CONF_ALTITUDE,
    CONF_HISTORY_DAYS,
    DEFAULT_HISTORY_DAYS,
    MAX_HISTORY_DAYS,
    MIN_HISTORY_DAYS,
)
from .coordinator import LWSConfigEntry, LWSCoordinator
from .entity import LWSEntity


@dataclass(frozen=True, kw_only=True)
class LWSNumberDescription(NumberEntityDescription):
    option: str


NUMBERS: tuple[LWSNumberDescription, ...] = (
    LWSNumberDescription(
        key="altitude",
        option=CONF_ALTITUDE,
        native_min_value=-500,
        native_max_value=6000,
        native_step=1,
        native_unit_of_measurement=UnitOfLength.METERS,
        mode=NumberMode.BOX,
        entity_category=EntityCategory.CONFIG,
    ),
    LWSNumberDescription(
        key="history_days",
        option=CONF_HISTORY_DAYS,
        native_min_value=MIN_HISTORY_DAYS,
        native_max_value=MAX_HISTORY_DAYS,
        native_step=1,
        native_unit_of_measurement=UnitOfTime.DAYS,
        mode=NumberMode.BOX,
        entity_category=EntityCategory.CONFIG,
    ),
)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LWSConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    async_add_entities(LWSNumber(entry.runtime_data, d) for d in NUMBERS)


class LWSNumber(LWSEntity, NumberEntity):
    entity_description: LWSNumberDescription

    def __init__(self, coordinator: LWSCoordinator, description: LWSNumberDescription) -> None:
        super().__init__(coordinator, description.key)
        self.entity_description = description

    @property
    def native_value(self) -> float:
        if self.entity_description.option == CONF_ALTITUDE:
            return self.coordinator.altitude
        return float(self.coordinator.config.get(CONF_HISTORY_DAYS, DEFAULT_HISTORY_DAYS))

    async def async_set_native_value(self, value: float) -> None:
        if self.entity_description.option == CONF_HISTORY_DAYS:
            value = int(value)
        await self.coordinator.async_set_option(self.entity_description.option, value)
