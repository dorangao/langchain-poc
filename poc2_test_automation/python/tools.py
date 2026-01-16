import os
from typing import Optional

import requests
from langchain.tools import tool

SERVER_URL = os.getenv("WDIO_SERVER_URL", "http://localhost:3000")
REQUEST_TIMEOUT = float(os.getenv("WDIO_TIMEOUT", "20"))


def _post(endpoint: str, payload: Optional[dict] = None) -> str:
    url = f"{SERVER_URL}{endpoint}"
    try:
        response = requests.post(url, json=payload, timeout=REQUEST_TIMEOUT)
    except requests.RequestException as exc:
        return f"Error calling {endpoint}: {exc}"

    content_type = response.headers.get("content-type", "")
    if content_type.startswith("application/json"):
        data = response.json()
        if not response.ok:
            return f"Error ({response.status_code}): {data.get('error', data)}"
        return data.get("message", str(data))

    if not response.ok:
        return f"Error ({response.status_code}): {response.text}"
    return response.text.strip()


@tool
def open_browser(_: str = "") -> str:
    """Open a new browser session using the WebDriverIO server."""
    return _post("/open")


@tool
def navigate_to_url(url: str) -> str:
    """Navigate the browser to the given URL."""
    return _post("/navigate", {"url": url})


@tool
def click_element(selector: str, timeout_ms: int = 5000) -> str:
    """Click an element in the browser identified by a CSS selector."""
    return _post("/click", {"selector": selector, "timeoutMs": timeout_ms})


@tool
def set_input_value(selector: str, value: str, timeout_ms: int = 5000) -> str:
    """Type text into an input field identified by a CSS selector."""
    return _post(
        "/set-value",
        {"selector": selector, "value": value, "timeoutMs": timeout_ms},
    )


@tool
def get_page_source(_: str = "") -> str:
    """Return the current page source HTML."""
    return _post("/get-page-source")


@tool
def get_text(selector: str, timeout_ms: int = 5000) -> str:
    """Get visible text from an element identified by a CSS selector."""
    return _post("/get-text", {"selector": selector, "timeoutMs": timeout_ms})


@tool
def element_exists(selector: str, timeout_ms: int = 2000) -> str:
    """Check whether an element exists on the page."""
    return _post("/element-exists", {"selector": selector, "timeoutMs": timeout_ms})


@tool
def close_browser(_: str = "") -> str:
    """Close the browser session and stop the driver."""
    return _post("/close")


BROWSER_TOOLS = [
    open_browser,
    navigate_to_url,
    click_element,
    set_input_value,
    get_page_source,
    get_text,
    element_exists,
    close_browser,
]
