# Auction room operations

The site keeps its gearbox link to /auctions. Visitors can sign in and apply between sales. Only an approved account can see the catalogue. An approval is tied to the customer ID. Older anonymous applications require a new submission. This release does not collect deposits or payments.

## Deploy in order

1. Back up the existing Supabase project and verify the deployment uses the current row in public.app_state with its updated_at trigger. Review existing administrators, bidder approvals and sessions. The earlier app_state migration granted public writes. Treat previous state as untrusted until audited. Invalidate suspect sessions and reset compromised credentials before a sale.
2. Configure SUPABASE_SECRET_KEY in the server environment on Vercel. The legacy SUPABASE_SERVICE_ROLE_KEY is also supported. Keep VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY as the public project settings. Never put a secret in a VITE_ variable. Deploy the server and verify site reads and writes using the new key before restricting database access.
3. Apply supabase/migrations/20261228_auction.sql to that same project. It removes anonymous and authenticated access to the shared row. It also creates the bid ledger, events and server RPCs. Older deployments relying on anonymous access will stop working. Do not roll back to a public-write configuration.
4. Change the development administrator password. The production room refuses activation while an active admin uses that password. Keep the room off until testing in an isolated project is complete.
5. In staging, test private preview with two approved customers and a third unapproved account. Submit identical offers at once. Verify one ledger row for that sequence, then retry the accepted request key. Verify a last-minute bid extends the deadline once. Check the other browser updates and a fresh login retrieves the same winner reference after expiry. Verify that a below-reserve result has no winner, and that a public client cannot read the tables or run either RPC.

## Run a sale

In Admin → Auctions, approve applications and create scheduled lots with a photo, USD prices and local closing time. The optional opening time delays bidding even if the room is on. Preview publishes the scheduled set to approved buyers. Enable bidding starts that set. Lots scheduled later wait for the next sale. End lot finalises one open vehicle. End sale finalises open lots and releases future lots. Closed results cannot be edited. The winner can open a prefilled WhatsApp message. Staff confirm the reference and mark the deal settled after handover.

USD cents are authoritative. Other currencies are approximate display values. A bid in the final 120 seconds adds 120 seconds. The database checks commit time and version under a row lock. Auction summaries and approvals share the site's versioned row, so writes across lots can contend. The ledger and event log are append-only for the API role. A broadcast carries no bidder or lot data and triggers an authenticated refresh. A visible active room also rechecks periodically and on reconnect. With no visitors, deadlines still block bids. The next request persists the close and winner. There is no idle worker or automatic outbound message.

For local development use AYAN_DB_FILE pointing to a disposable file and run npm run dev. This adapter supports one development process. Run node --test server/*.test.mjs for local HTTP, deadline and simulated PostgREST contention tests.
