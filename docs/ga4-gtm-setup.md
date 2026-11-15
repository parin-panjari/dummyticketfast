# GA4 and Google Tag Manager setup

The website source contains the official Google Tag Manager container snippet for `GTM-MHCC5GH4`, including its noscript fallback. GA4 is intentionally not loaded directly by the app; configure it through GTM to avoid duplicate tracking. The source code cannot confirm that the container has been configured, tested, or published; do not treat analytics as active until the manual steps below are completed.

## Configure the container

1. In GTM, create one **Google tag** with tag ID `G-1TXW4CEMGF`.
2. In the Google tag configuration settings, set `send_page_view` to `false` (in some GTM interfaces, turn off **Send a page view event when this configuration loads**). Also set configuration parameter `page_location` to `{{DLV - page_location}}`. The initial safe value is placed in `dataLayer` before GTM loads, and app events update it with a sanitized route.
3. Trigger the Google tag on **Initialization – All Pages**.
4. Create each **Google Analytics: GA4 Event** tag below, set its event name exactly as listed, set `page_location` event parameter to `{{DLV - page_location}}`, and add the event-specific parameters in the table. Use Measurement ID `G-1TXW4CEMGF` if the interface asks for one; in newer interfaces, select the Google tag created above.
5. For each event tag, create a **Custom Event** trigger with the exact event name, matching case, and **All Custom Events**.
6. In the GA4 web data stream, disable Enhanced Measurement's **Page changes based on browser history events** if enabled. The app pushes route page views itself; do not add a separate GTM **History Change** page-view tag.
7. In GTM Preview, verify one `page_view` per route transition and the event tags below, then submit/publish the container version.

Create one **Data Layer Variable** named `DLV - page_location`, with Data Layer Variable Name `page_location` and Version 2. Create the remaining variables below in the same way, using each parameter's exact spelling.

## Event payloads

| Data layer event | GA4 event | Parameters |
| --- | --- | --- |
| `page_view` | `page_view` | `page_location`, `page_path`, `page_title` |
| `view_guide` | `view_guide` | `page_location`, `guide_slug`, `guide_title` |
| `search_flights` | `search_flights` | `page_location`, `trip_type`, `currency` |
| `view_search_results` | `view_search_results` | `page_location`, `result_count`, `currency` |
| `select_flight` | `select_flight` | `page_location`, `currency` |
| `begin_checkout` | `begin_checkout` | `page_location`, `currency` |
| `purchase` | `purchase` | `page_location`, `transaction_id`, `value`, `currency` |

Create GTM Data Layer Variables with the exact parameter names above and map each one to its corresponding GA4 event parameter. `purchase.transaction_id` is the internal unique booking ID. `purchase.value` is the captured amount expressed in major currency units; `purchase.currency` is the captured currency code.

The implementation deliberately excludes passenger/contact data, PNR, route/date search details, checkout query strings, and payment-provider IDs. `page_location` is sanitized to the origin plus a known route; query strings and dynamic booking/user identifiers are excluded. Unknown paths are reported as `/not-found`. Map `page_location` on **every** GA4 Event tag to prevent GA4 from falling back to the browser's unsanitized URL. It does not send `items` because the service has no product line items in the verified booking response.

## Validation before publishing

- In GTM Preview, confirm a `page_view` on initial load and when the pathname changes. Query-only changes (such as running another search on the results route) do not create a second page view. Confirm no query string or booking/user identifier in `page_location` or `page_path` on any event.
- Confirm `view_guide` fires once for each of the seven published guides.
- Submit a valid search and verify `search_flights`; successful result API responses (including zero results) emit `view_search_results`. Failed requests do not.
- Select a result and reach checkout to verify `select_flight` and `begin_checkout`.
- Complete a payment only in a safe test environment. Confirm the booking endpoint reports `paid`/`confirmed` before checking the `purchase` event. Refresh the confirmation page and verify no second purchase is emitted.
- Check GA4 DebugView and ensure no duplicate page views from the Google tag or Enhanced Measurement.

If the site needs consent-gated analytics for its target jurisdictions, connect the site's consent banner to GTM Consent Mode before publishing. No consent manager is currently present in this project.
