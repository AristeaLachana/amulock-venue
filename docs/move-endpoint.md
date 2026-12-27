# Move claim — endpoint reference

`POST /api/v1/venue/claims/{claim_id}/move` moves a **stored** claim to another free position (e.g. to consolidate
hangers, free a broken rail, or re-organize during the night). The endpoint is implemented in the Amulock API, and
the venue app's **Move** dialog calls it.

The OpenAPI spec at <http://localhost:5000/docs> is authoritative — this doc records the semantics behind it.

## Endpoint

```
POST /api/v1/venue/claims/{claim_id}/move
Authorization: Bearer <Clerk session token>   (same auth as the other venue endpoints)
Content-Type: application/json
```

### Request body

```json
{
  "positionId": "3fa85f64-5717-4562-b3fc-2c963f66afa6"
}
```

- `positionId` (required, UUID) — the target position. The frontend only offers **free, active** positions of the
  claim's event, but the endpoint validates on its own.

### Success response — `200`

`ClaimResponse` — the same schema the other claim endpoints return, with:

- `status`: still `"stored"`
- `position`: the **new** position
- `storedAt`: unchanged (the original drop-off time)
- `collectedAt`: `null`

Moving to the position the claim already holds is a `200` no-op — the claim is returned unchanged.

### Errors

Same `{"error": "Code", "message": "…"}` envelope as the rest of the API:

| `error` | HTTP | Meaning |
| --- | --- | --- |
| `ClaimNotFoundError` | 404 | No claim with this id for the venue. |
| `PositionNotFoundError` | 404 | No usable position with this id for the venue — unknown, belonging to another venue, or inactive. |
| `ClaimWrongStateError` | 409 | The claim is not currently stored (pending / collected / unclaimed). |
| `PositionOccupiedError` | 409 | The target position already holds a stored claim. |

There is no `EventNotOpenError` for move: closing an event turns its stored claims into `unclaimed`, so moving a
claim of a closed event surfaces as `ClaimWrongStateError`.

The frontend matches on the `error` code, not the HTTP status.

## Semantics

1. Lock the claim's event, then the claim row — a concurrent close can't slip between the checks and the write.
2. The claim must belong to the venue and be `stored`; anything else is `ClaimNotFoundError` or `ClaimWrongStateError`.
3. Same position → no-op: the claim is returned as is.
4. The target must belong to the venue, be active, and be free within the claim's event (no other `stored` claim of
   that event holds it) — otherwise `PositionNotFoundError` or `PositionOccupiedError`.
5. Re-point the claim to the target position in a single transaction. If two moves race onto the same position and
   hit the one-claim-per-position unique constraint, the loser gets `PositionOccupiedError`.
6. `storedAt` is not touched; a fresh `ClaimResponse` is returned.

## Example

```
curl -X POST http://localhost:5000/api/v1/venue/claims/0193a1f2-3b45-7c89-0abc-def012345678/move \
  -H "Authorization: Bearer <clerk session token>" \
  -H "Content-Type: application/json" \
  -d '{"positionId": "3fa85f64-5717-4562-b3fc-2c963f66afa6"}'
```

```json
{
  "id": "0193a1f2-3b45-7c89-0abc-def012345678",
  "eventId": "0193a1f0-0000-7000-8000-000000000001",
  "status": "stored",
  "source": "guest",
  "contactType": "phone",
  "contactHint": "+30•••••••4567",
  "note": "black jacket + red scarf",
  "position": { "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6", "zone": "B", "number": 12, "label": "B-12", "isActive": true },
  "createdAt": "2026-12-10T18:42:11Z",
  "storedAt": "2026-12-10T18:44:03Z",
  "collectedAt": null
}
```
