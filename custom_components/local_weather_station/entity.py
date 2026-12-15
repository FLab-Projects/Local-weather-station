"""Base entity."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.update_coordinator import CoordinatorEntity

from .const import DOMAIN, MANUFACTURER
from .coordinator import LWSCoordinator


def station_device_info(coordinator: LWSCoordinator) -> DeviceInfo:
    entry = coordinator.config_entry
    return DeviceInfo(
        identifiers={(DOMAIN, entry.entry_id)},
        name=entry.title,
        manufacturer=MANUFACTURER,
        model="Local forecast engine",
        entry_type=DeviceEntryType.SERVICE,
    )


class LWSEntity(CoordinatorEntity[LWSCoordinator]):
    """Entity bound to one station."""

    _attr_has_entity_name = True

    def __init__(self, coordinator: LWSCoordinator, key: str) -> None:
        super().__init__(coordinator)
        self._attr_unique_id = f"{coordinator.config_entry.entry_id}_{key}"
        self._attr_translation_key = key
        self._attr_device_info = station_device_info(coordinator)
