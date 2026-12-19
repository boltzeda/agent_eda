"""Read-only account verification using the active profile's Boltzmann login."""

from rich.panel import Panel
from rich.text import Text


def status_panel():
    from plugins.boltzmann.auth import available, authenticate_api_key, current_key
    from hermes_cli.skin_engine import get_active_skin
    from plugins.boltzmann.host import profile_label

    skin = get_active_skin()
    body = Text(style=skin.get_color("banner_text"))

    def field(name, value):
        body.append(name + ": ", style=f"bold {skin.get_color('banner_title')}")
        body.append(str(value) + "\n")

    field("Profile", profile_label())
    key = current_key()
    if not key:
        field("Status", "Not logged in — no Boltzmann key saved for this profile.")
        body.append("Run /boltz-pcb_login to sign in.")
    elif not available():
        field("Status", "Not logged in — a key is saved, but profile authorization is missing or invalid.")
        field("Model access", "Locked")
        body.append("Run /boltz-pcb_login and verify the existing key.")
    else:
        field("Model access", "Enabled for this profile")
        verification = authenticate_api_key(key)
        # Do not display the old account if another command rotated/revoked
        # the credential while its verification request was in flight.
        if current_key() != key or not available():
            field("Status", "Login changed during verification. Run /boltz-pcb_status again.")
        elif not verification.authenticated:
            field("Status", "Verification failed — current login could not be confirmed.")
            body.append(verification.message)
        else:
            field("Status", "Logged in — verified with Boltzmann.")
            field("Email", verification.email or "Not provided by the service")
            for label, value in (("Available credits", verification.credits),
                                 ("Frozen credits", verification.frozen_credits)):
                field(label, f"{value:,.2f}" if value is not None else "Not provided by the service")
    background = skin.get_color("terminal_elevated")
    surface = f" on {background}" if background else ""
    return Panel(body, title=Text("Boltzmann status", style=f"bold {skin.get_color('banner_title')}"),
                 border_style=skin.get_color("banner_border"),
                 style=f"{skin.get_color('banner_text')}{surface}",
                 expand=False)


def run(cli, command):
    if len(command.split()) != 1:
        cli._console_print(Text("Usage: /boltz-pcb_status (checks the active profile)."))
        return
    cli._console_print(Text("Checking Boltzmann status for the active profile…"))
    try:
        panel = status_panel()
    except (OSError, RuntimeError, ValueError):
        cli._console_print(Text("Could not read Boltzmann status for this profile. No login settings were changed."))
        return
    cli._console_print(panel)
