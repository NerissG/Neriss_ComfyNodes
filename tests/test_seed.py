"""Checks the seed node's schema contract with the frontend widget."""

from __future__ import annotations

import asyncio
import unittest
from unittest.mock import patch

from comfy_test_support import execution, seed


class SeedNodeTests(unittest.TestCase):
    def test_input_is_a_plain_int_drawn_by_the_custom_widget(self) -> None:
        info = seed.NerissSeed.INPUT_TYPES()["required"]["seed"]
        self.assertEqual(info[0], "INT")
        self.assertEqual(info[1]["widgetType"], "NERISS_SEED")
        self.assertIs(info[1]["control_after_generate"], False)
        self.assertIs(info[1]["socketless"], True)

    def test_seed_passes_through_unchanged(self) -> None:
        for value in (0, 2**53 - 1, seed.MAX_SEED):
            self.assertEqual(seed.NerissSeed.execute(value).args, (value,))

    def test_prompt_validation_enforces_the_range(self) -> None:
        with_seed = {"1": {"class_type": "Neriss_Seed", "inputs": {"seed": seed.MAX_SEED + 1}}}
        mappings = {"Neriss_Seed": seed.NerissSeed}
        with patch.dict(execution.nodes.NODE_CLASS_MAPPINGS, mappings):
            valid, errors, _ = asyncio.run(execution.validate_inputs("test", with_seed, "1", {}))
            self.assertFalse(valid)
            self.assertEqual(errors[0]["type"], "value_bigger_than_max")
            with_seed["1"]["inputs"]["seed"] = seed.MAX_SEED
            valid, errors, _ = asyncio.run(execution.validate_inputs("test", with_seed, "1", {}))
            self.assertTrue(valid, errors)
