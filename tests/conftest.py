"""Fixtures."""

import pytest


@pytest.fixture
def auto_enable_custom_integrations(recorder_mock, enable_custom_integrations):
    """Recorder must start before hass; then load custom_components/."""
    return
