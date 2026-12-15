"""Self-correction switch."""

from __future__ import annotations

from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import CONF_SELF_CORRECTION
from .coordinator import LWSConfigEntry, LWSCoordinator
from .entity import LWSEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LWSConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    async_add_entities([LWSSelfCorrectionSwitch(entry.runtime_data)])


class LWSSelfCorrectionSwitch(LWSEntity, SwitchEntity):
    """Apply the bias the forecaster learned from its own past errors."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: LWSCoordinator) -> None:
        super().__init__(coordinator, CONF_SELF_CORRECTION)

    @property
    def is_on(self) -> bool:
        return self.coordinator.self_correction

    async def async_turn_on(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_option(CONF_SELF_CORRECTION, True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        await self.coordinator.async_set_option(CONF_SELF_CORRECTION, False)
