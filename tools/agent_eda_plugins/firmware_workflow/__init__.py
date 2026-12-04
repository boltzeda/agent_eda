"""Register independent firmware utilities."""

def register(ctx):
    from .tools import SCHEMA, handle
    ctx.register_tool(name="firmware_tool", toolset="firmware_workflow", schema=SCHEMA,
                      handler=handle, emoji="🔌")
