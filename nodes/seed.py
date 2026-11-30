from __future__ import annotations

from comfy_api.latest import io

MAX_SEED = 0xFFFFFFFFFFFFFFFF


class NerissSeed(io.ComfyNode):
    @classmethod
    def define_schema(cls) -> io.Schema:
        return io.Schema(
            node_id="Neriss_Seed",
            display_name="🔨 Seed",
            category="Neriss/Utils",
            description=(
                "One seed for any number of samplers. Random rolls a new seed on every run and shows the one it used; "
                "Fixed keeps it. Seeds you run are kept in a history you can pick from."
            ),
            inputs=[
                io.Int.Input(
                    "seed",
                    default=0,
                    min=0,
                    max=MAX_SEED,
                    # The frontend widget owns the random mode, so Comfy must not add its own control.
                    control_after_generate=False,
                    socketless=True,
                    extra_dict={"widgetType": "NERISS_SEED"},
                ),
            ],
            outputs=[io.Int.Output("seed")],
            search_aliases=["seed", "noise seed", "random seed", "seed history"],
        )

    @classmethod
    def execute(cls, seed: int) -> io.NodeOutput:  # ty: ignore[invalid-method-override] - Comfy invokes schema-defined keyword inputs.
        return io.NodeOutput(seed)
