"""Keeps the web page on the home network, and stores the moods shared by every phone."""

from pathlib import Path

import esphome.codegen as cg
import esphome.config_validation as cv
from esphome.const import CONF_ID
from esphome.core import CORE
from esphome.helpers import copy_file_if_changed

DEPENDENCIES = ["web_server", "captive_portal"]

LedLocal = cg.esphome_ns.namespace("led_local").class_("LedLocal", cg.Component)
CONFIG_SCHEMA = cv.Schema({cv.GenerateID(): cv.declare_id(LedLocal)}).extend(cv.COMPONENT_SCHEMA)


async def to_code(config):
    var = cg.new_Pvariable(config[CONF_ID])
    await cg.register_component(var, config)
    script = "spread_stream.py"
    copy_file_if_changed(Path(__file__).parent / script, CORE.relative_build_path(script))
    cg.add_platformio_option("extra_scripts", [f"pre:{script}"])
