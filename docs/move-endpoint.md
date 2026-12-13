# Move claim — backend contract

The venue app needs one endpoint the current Amulock API doesn't have yet: moving a **stored** claim to another
free position (e.g. to consolidate hangers, free a broken rail, or re-organize during the night).

The frontend is already wired to this contract. Until the endpoint exists, the **Move** dialogs show:

> Moving isn't available on your API yet. Add the move endpoint using the contract in docs/move-endpoint.md —
> this dialog will work right away after that.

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
  claim's event, but the endpoint must still validate.

### Success response — `200`

`ClaimResponse` — the same schema the other claim endpoints return, with:

- `status`: still `"stored"`
- `position`: the **new** position
- `storedAt`: unchanged (the original drop-off time)
- `collectedAt`: `null`

### Errors

Same `{"error": "Code", "message": "…"}` envelope as the rest of the API:

| `error` | Meaning |
| --- | --- |
| `ClaimNotFoundError` | No claim with this id for the venue. |
| `ClaimWrongStateError` | The claim is not currently stored (pending / collected / unclaimed). |
| `EventNotOpenError` | The claim's event is not open. |
| `PositionNotFoundError` | No position with this id for the venue. |
| `PositionOccupiedError` | The target position already holds a stored claim. |

(HTTP status codes can follow the existing conventions for these codes in the codebase — the frontend matches on the
`error` code, not the status.)

## Suggested semantics

1. Verify the claim belongs to the venue, is `stored`, and its event is open.
2. Verify the target position belongs to the venue, is active, and is not occupied by another stored claim in the
   same event.
3. Re-point the claim to the target position (single transaction).
4. Do not touch `storedAt`; emit a fresh `ClaimResponse`.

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
