"""Maintenance buttons."""

from __future__ import annotations

from homeassistant.components.button import ButtonEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .coordinator import LWSConfigEntry, LWSCoordinator
from .entity import LWSEntity


async def async_setup_entry(
    hass: HomeAssistant,
    entry: LWSConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    coordinator = entry.runtime_data
    async_add_entities([RebuildModelButton(coordinator), ResetLearningButton(coordinator)])


class RebuildModelButton(LWSEntity, ButtonEntity):
    """Re-read the long-term statistics and rebuild climatology/analogs now."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: LWSCoordinator) -> None:
        super().__init__(coordinator, "rebuild_model")

    async def async_press(self) -> None:
        await self.coordinator.async_rebuild_model()


class ResetLearningButton(LWSEntity, ButtonEntity):
    """Forget the learned corrections and error statistics."""

    _attr_entity_category = EntityCategory.CONFIG

    def __init__(self, coordinator: LWSCoordinator) -> None:
        super().__init__(coordinator, "reset_learning")

    async def async_press(self) -> None:
        await self.coordinator.async_reset_learning()
