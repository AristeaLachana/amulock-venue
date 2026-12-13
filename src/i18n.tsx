import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { setActiveLocale } from './utils'

// ---------------------------------------------------------------- dictionary

/**
 * Flat UI strings for both languages, following the guest app's
 * scripts/dictionary.js pattern (plain object, no i18n library).
 *
 * The Greek copy is a best-effort translation matching the guest dictionary's
 * register (informal singular) — it still needs a native-speaker review pass.
 */

const en = {
  // -- Common
  'common.loading': 'Loading…',
  'common.closeDialog': 'Close dialog',
  'common.confirm': 'Confirm',
  'common.cancel': 'Cancel',
  'common.save': 'Save',
  'common.retry': 'Try again',
  'common.startOver': 'Start over',
  'common.phone': 'Phone',
  'common.email': 'Email',
  'common.contactType': 'Contact type',
  'common.move': 'Move',
  'common.edit': 'Edit',
  'common.view': 'View',
  'common.store': 'Store',
  'common.anotherCode': 'Try another code',

  // -- Navigation & shell
  'nav.dashboard': 'Dashboard',
  'nav.dropoff': 'Drop-off',
  'nav.pickup': 'Pickup',
  'nav.positions': 'Positions',
  'nav.events': 'Events',
  'shell.console': 'Venue console',
  'shell.venueFallback': 'Venue',
  'shell.live': 'Live · {name}',
  'shell.closed': 'Cloakroom closed',
  'shell.language': 'Language',
  'shell.venueMissingTitle': 'No venue is linked to this account yet.',
  'shell.venueMissingBody':
    'Create the Clerk user.created webhook pointing at POST http://localhost:5000/api/v1/webhooks/clerk, then sign out and back in. See README.md for details.',

  // -- Auth
  'auth.loadingSession': 'Loading your session…',

  // -- Badges
  'badge.statusPending': 'Pending',
  'badge.statusStored': 'Stored',
  'badge.statusCollected': 'Collected',
  'badge.statusUnclaimed': 'Unclaimed',
  'badge.eventLive': 'Live',
  'badge.eventDraft': 'Draft',
  'badge.eventClosed': 'Closed',
  'badge.sourceGuest': 'Guest QR',
  'badge.sourceCounter': 'At counter',
  'badge.all': 'All',

  // -- Claim card
  'claim.guestTitle': 'Guest claim',
  'claim.created': 'Created {when}',
  'claim.stored': 'Stored {when}',
  'claim.collected': 'Collected {when}',

  // -- Claim action errors (frontend-known API error codes)
  'claimErrors.fallback': 'Something went wrong. Please try again.',
  'claimErrors.positionOccupied': 'That position was just taken — pick another one.',
  'claimErrors.noFreePosition': 'There are no free positions left.',
  'claimErrors.eventNotOpen': 'The cloakroom is not open right now.',
  'claimErrors.claimWrongState': 'The claim is not in the right state for that action — refresh and try again.',
  'claimErrors.claimNotFound': 'That claim no longer exists — refresh the list.',
  'claimErrors.positionNotFound': 'That position no longer exists — refresh the list.',

  // -- Claim action modals
  'modal.storeTitle': 'Store claim',
  'modal.storeButton': 'Store',
  'modal.storeNextFree': 'Store at next free',
  'modal.moveTitle': 'Move claim',
  'modal.moveButton': 'Move',
  'modal.moveIntro': 'Move the claim from {from} to another free position. The claim stays stored; nothing changes for the guest.',
  'modal.moveUnavailable':
    "Moving isn't available on your API yet. Add the move endpoint using the contract in docs/move-endpoint.md — this dialog will work right away after that.",

  // -- Generic errors
  'err.reachApi': 'Could not reach the Amulock API.',
  'err.eventAlreadyOpen': 'Another event is already open. Close it first.',
  'err.eventWrongState': 'This event can no longer be opened.',
  'err.eventClosedEdit': 'Closed events cannot be edited.',
  'err.openEvent': 'Could not open the event.',
  'err.closeEvent': 'Could not close the event.',
  'err.renameVenue': 'Could not rename the venue.',
  'err.loadCurrent': 'Could not load the current event.',
  'err.loadClaims': 'Could not load claims.',
  'err.loadEvents': 'Could not load events.',
  'err.loadEvent': 'Could not load the event.',
  'err.loadPositions': 'Could not load positions.',
  'err.searchFailed': 'The search failed.',
  'err.returnItems': 'Could not return the items.',
  'err.createClaim': 'Could not create the claim.',
  'err.createPositions': 'Could not create the positions.',

  // -- Flash messages
  'flash.venueRenamed': 'Venue renamed — guests will see the new name.',
  'flash.eventLiveNamed': '“{name}” is live.',
  'flash.eventIsLive': 'Event is live.',
  'flash.eventClosedNamed': '“{name}” closed. Stored claims are now unclaimed.',
  'flash.eventClosed': 'Event closed. Stored claims are now unclaimed and can still be returned at pickup.',
  'flash.itemsReturned': 'Items returned — {label} is free again.',
  'flash.activated': '{label} activated.',
  'flash.deactivated': '{label} deactivated.',

  // -- Confirm dialogs
  'confirm.closeTitle': 'Close the event?',
  'confirm.closeMessage':
    'Closing ends the cloakroom for this event. Stored claims stay as unclaimed — items can still be returned later at pickup. Pending claims are deleted.',
  'confirm.closeButton': 'Close event',
  'confirm.returnTitle': 'Return the items?',
  'confirm.returnMessage': 'This hands the items at {label} back to the guest and frees the position.',
  'confirm.returnItems': 'Return items',

  // -- Dashboard
  'dash.title': 'Dashboard',
  'dash.description': 'Live overview of your cloakroom.',
  'dash.loadingVenue': 'Loading your venue…',
  'dash.openSince': 'Open since {when}',
  'dash.closedTitle': 'The cloakroom is closed',
  'dash.closedBody': 'Open an event to start accepting items at drop-off.',
  'dash.openName': 'Open “{name}”',
  'dash.noDrafts': 'No draft events — create a new one on the Events page.',
  'dash.venue': 'Venue',
  'dash.rename': 'Rename',
  'dash.venueQr': 'Venue QR',
  'dash.nameYourVenue': 'Name your venue — it’s shown to guests on their claim screen.',
  'dash.setupTitle': 'Set up your venue',
  'dash.step1Label': 'Positions created',
  'dash.step1Action': 'Add positions',
  'dash.step2Label': 'First event created',
  'dash.step2Action': 'Create event',
  'dash.step3Label': 'Event open',
  'dash.step3Action': 'Open an event',
  'dash.recentEvents': 'Recent events',
  'dash.viewAll': 'View all →',
  'dash.noEvents': 'No events yet.',
  'dash.freePositions': 'Free positions',

  // -- Drop-off
  'dropoff.title': 'Drop-off',
  'dropoff.description': 'Scan the guest’s QR, pick a free position, store the items.',
  'dropoff.openEventFirstTitle': 'Open an event first',
  'dropoff.openEventFirstBody': 'Drop-offs happen inside an open event. Create or open an event, then come back.',
  'dropoff.goToEvents': 'Go to events',
  'dropoff.readingCode': 'Reading the code…',
  'dropoff.storedAtPrefix': 'Stored at',
  'dropoff.positionsStillFree': '{count} positions still free.',
  'dropoff.scanNext': 'Scan next guest',
  'dropoff.readyToStore': 'Ready to store',
  'dropoff.wrongEventNotice': 'This claim belongs to a different event — it can’t be stored in the current one.',
  'dropoff.alreadyStoredNotice': 'Already stored at {label} — dropped off at {when}.',
  'dropoff.unclaimedNotice': 'This claim was left behind when its event closed. The items can still be returned.',
  'dropoff.alreadyCollected': 'Already collected at {when}.',
  'dropoff.noClaimTitle': 'No claim behind this code',
  'dropoff.noClaimBody':
    'The guest creates their claim by scanning your venue QR (Dashboard → Venue QR) with their phone. If they have no signal or working phone, create the claim here at the counter instead.',
  'dropoff.createAtCounter': 'Create claim at counter',
  'dropoff.couldNotRead': 'Could not read the code.',
  'dropoff.entryAria': 'How the guest arrives',
  'dropoff.scanQr': 'Scan QR',
  'dropoff.noQr': 'No QR',
  'dropoff.returnItemsNow': 'Return items now',
  'dropoff.returnTitle': 'Return the items now?',
  'dropoff.returnMessage': 'This returns the items stored at {label} and frees the position.',
  'dropoff.storeAt': 'Store at {label}',
  'dropoff.storeNextFree': 'Store at next free position',
  'dropoff.noFreePositions': 'No free positions',
  'dropoff.manualNotice':
    'For guests with no signal or working phone: create the claim here, store it like any other, and find the guest by this contact at pickup.',
  'dropoff.guestPhone': 'Guest phone',
  'dropoff.guestEmail': 'Guest email',
  'dropoff.phoneInvalid': 'Enter a valid phone number, e.g. +30 69 123 45 67.',
  'dropoff.emailInvalid': 'Enter a valid email address.',
  'dropoff.note': 'Note',
  'dropoff.noteHint': 'Optional — one line about the items, e.g. “black jacket + red scarf”.',
  'dropoff.storage': 'Storage',
  'dropoff.storeNow': 'Store now',
  'dropoff.leavePending': 'Leave pending',
  'dropoff.storeNowHint': 'Store the items right away at a position you pick (or the next free one).',
  'dropoff.leavePendingHint': 'Leave the claim pending — store it later from this page or the event’s claims list.',
  'dropoff.createClaim': 'Create claim',
  'dropoff.storedFlash': 'Claim stored at {label}.',
  'dropoff.pendingFlash': 'Pending claim created — store it below.',

  // -- Pickup
  'pickup.title': 'Pickup',
  'pickup.description': 'Scan the guest’s QR and return the items — or find them by phone/email.',
  'pickup.storedNotice': 'Stored at {label} — hand the items back to the guest.',
  'pickup.unclaimedNotice':
    'Left behind — this claim was never picked up before its event closed. Verify the guest and return the items.',
  'pickup.pendingNotice': 'Not stored yet — there is nothing to return. Store the items at drop-off first.',
  'pickup.collectedFooter': 'Already collected — the guest picked up their items earlier.',
  'pickup.couldNotReadTitle': 'Could not read the code',
  'pickup.noClaimBody': 'If the guest has no signal or working phone, search for their claim by phone or email instead.',
  'pickup.searchByContact': 'Search by phone or email',
  'pickup.findClaim': 'Find the claim',
  'pickup.entryAria': 'How to find the claim',
  'pickup.phoneEmail': 'Phone / email',
  'pickup.searching': 'Searching…',
  'pickup.resultsOne': '{count} claim for {contact}.',
  'pickup.resultsMany': '{count} claims for {contact}.',
  'pickup.verifyIdentity': 'Verify the guest’s identity before returning items.',
  'pickup.noClaimsTitle': 'No claims match',
  'pickup.noClaimsFor': 'No claims were found for this {type}. Check it with the guest and try again.',
  'pickup.searchScope': 'Search scope',
  'pickup.thisEvent': 'This event',
  'pickup.allEvents': 'All events',
  'pickup.scopeEventHint': 'Only claims from the open event.',
  'pickup.scopeAllHint': 'Every event of your venue — useful for items left behind after closing.',
  'pickup.findClaims': 'Find claims',
  'pickup.minChars': 'Enter at least 3 characters.',
  'pickup.anotherEvent': 'Another event',
  'pickup.goToDropoff': 'Go to drop-off',

  // -- Events
  'events.title': 'Events',
  'events.description': 'Create events and open the cloakroom for the night.',
  'events.newEvent': 'New event',
  'events.noEventsTitle': 'No events yet',
  'events.noEventsBody': 'Create your first event, then open it when the cloakroom starts.',
  'events.createEvent': 'Create event',
  'events.loadingEvents': 'Loading events…',
  'events.starts': 'Starts {when}',
  'events.open': 'Open',
  'events.close': 'Close',

  // -- Event detail
  'eventDetail.title': 'Event',
  'eventDetail.loadingEvent': 'Loading event…',
  'eventDetail.backToEvents': 'Back to events',
  'eventDetail.openEvent': 'Open event',
  'eventDetail.closeEvent': 'Close event',
  'eventDetail.claims': 'Claims',
  'eventDetail.oldestFirst': 'Oldest first',
  'eventDetail.refreshes': 'refreshes every few seconds',
  'eventDetail.filterAria': 'Filter claims by status',
  'eventDetail.noClaimsTitle': 'No claims yet',
  'eventDetail.noClaimsBody': 'Claims appear here once guests create them and staff store items.',
  'eventDetail.nothingHere': 'Nothing here',
  'eventDetail.noClaimsForFilter': 'No {status} claims in this event right now.',
  'eventDetail.loadingClaims': 'Loading claims…',

  // -- Positions
  'positions.title': 'Positions',
  'positions.description': 'Your zones and positions, with live occupancy while an event is open.',
  'positions.addPositions': 'Add positions',
  'positions.loadingPositions': 'Loading positions…',
  'positions.zoneOne': '{count} zone',
  'positions.zoneMany': '{count} zones',
  'positions.positionCount': '{count} positions',
  'positions.freeNow': '{count} free now',
  'positions.noEventOpen': 'no event open',
  'positions.occupancyLive':
    'Live occupancy of “{name}” — refreshes every few seconds. Tap a position for details and actions.',
  'positions.occupancyClosed': 'Occupancy shows here while an event is open. Tap a position to activate or deactivate it.',
  'positions.positionTitle': 'Position {label}',
  'positions.occupiedNotice': 'Occupied — a claim is stored here.',
  'positions.free': 'Free — no claim is stored here.',
  'positions.freeRightNow': 'Free right now — no claim is stored here.',
  'positions.inactive': 'Inactive — hidden from free positions during events.',
  'positions.moveClaim': 'Move claim',
  'positions.deactivate': 'Deactivate',
  'positions.activate': 'Activate',
  'positions.deactivateTitle': 'Deactivate {label}?',
  'positions.deactivateOccupied':
    'A claim is still stored here. Deactivating hides the position from free ones — consider moving the claim first.',
  'positions.deactivatePlain': 'Inactive positions are hidden from free positions during events. You can reactivate anytime.',
  'positions.createdOne': 'Created 1 position.',
  'positions.createdMany': 'Created {count} positions.',
  'positions.addTitle': 'Add positions',
  'positions.zoneLabel': 'Zone',
  'positions.zoneHint': 'e.g. A — leave empty if you don’t use zones; labels are then just the number.',
  'positions.fromNumber': 'From number',
  'positions.toNumber': 'To number',
  'positions.toHint': 'Optional',
  'positions.rangeHint': 'Creates positions from “From” to “To” (inclusive) in the zone. Example: zone A, 1–40 → A-1 … A-40.',
  'positions.fromError': '“From” must be 1 or more.',
  'positions.toError': '“To” must be greater than or equal to “From”.',
  'positions.createPositions': 'Create positions',
  'positions.positionExistsError': 'Some of those positions already exist in this zone. Try a different range.',

  // -- Position grid
  'grid.free': 'Free',
  'grid.occupied': 'Occupied',
  'grid.inactive': 'Inactive',
  'grid.noPositions': 'No positions yet. Add positions to get started.',
  'grid.zone': 'Zone {zone}',
  'grid.positionsLabel': 'Positions',
  'grid.freeFraction': '{free}/{total} free',
  'grid.cellOccupied': '{label} — occupied',
  'grid.cellFree': '{label} — free',
  'grid.cellInactive': '{label} — inactive',
  'grid.ariaOccupied': '{label}, occupied',

  // -- Position picker
  'picker.selectedPosition': 'Position: {label}',
  'picker.nextFree': 'Next free: {label}',
  'picker.noFree': 'No free positions',
  'picker.freeCount': '{count} free',
  'picker.tapHint': 'Tap a free position to choose it. Tap it again to go back to next-free.',

  // -- QR scanner / token input
  'qr.paused': 'Camera paused',
  'qr.hint': 'Hold the guest’s QR code steady inside the frame.',
  'qr.switchCamera': 'Switch camera',
  'qr.cameraDenied': 'Camera access was denied. Allow camera access for this site, or type the code below.',
  'qr.cameraNotFound': 'No camera was found on this device. Type the code below instead.',
  'qr.cameraFailed': 'The camera could not start. Type the code below instead.',
  'qr.notClaimCode': 'That QR code doesn’t contain an Amulock claim code.',
  'token.label': 'Or type the code manually',
  'token.invalid': 'That does not look like an Amulock code. Codes start with c_ or v_ and are 24 characters long.',
  'token.lookUp': 'Look up',

  // -- Venue QR modal
  'venueQr.title': 'Venue QR code',
  'venueQr.description':
    'Guests scan this QR with their phone to open Amulock and create their claim before drop-off. Print it and keep it visible at the entrance.',
  'venueQr.copyToken': 'Copy venue token',
  'venueQr.download': 'Download PNG',

  // -- Event form modal
  'eventForm.editTitle': 'Edit event',
  'eventForm.newTitle': 'New event',
  'eventForm.name': 'Name',
  'eventForm.namePlaceholder': 'e.g. Saturday live night',
  'eventForm.nameError': 'Give the event a name (1–120 characters).',
  'eventForm.startsAt': 'Starts at',
  'eventForm.startsAtHint': 'When the cloakroom starts accepting items.',
  'eventForm.offerText': 'Offer text',
  'eventForm.offerHint': 'Optional — shown to guests on the venue and claim screens, e.g. a drinks offer.',
  'eventForm.offerPlaceholder': 'e.g. Show this for 10% off cocktails',
  'eventForm.saveChanges': 'Save changes',
}

/** Greek must cover every English key — a missing string fails typecheck. */
const el: Record<keyof typeof en, string> = {
  // -- Common
  'common.loading': 'Φόρτωση…',
  'common.closeDialog': 'Κλείσιμο παραθύρου',
  'common.confirm': 'Επιβεβαίωση',
  'common.cancel': 'Ακύρωση',
  'common.save': 'Αποθήκευση',
  'common.retry': 'Δοκίμασε ξανά',
  'common.startOver': 'Ξεκίνα από την αρχή',
  'common.phone': 'Κινητό',
  'common.email': 'Email',
  'common.contactType': 'Τύπος επικοινωνίας',
  'common.move': 'Μετακίνηση',
  'common.edit': 'Επεξεργασία',
  'common.view': 'Προβολή',
  'common.store': 'Αποθήκευση',
  'common.anotherCode': 'Δοκίμασε άλλον κωδικό',

  // -- Navigation & shell
  'nav.dashboard': 'Επισκόπηση',
  'nav.dropoff': 'Κατάθεση',
  'nav.pickup': 'Παραλαβή',
  'nav.positions': 'Θέσεις',
  'nav.events': 'Εκδηλώσεις',
  'shell.console': 'Κονσόλα διαχείρισης',
  'shell.venueFallback': 'Χώρος',
  'shell.live': 'Σε λειτουργία · {name}',
  'shell.closed': 'Η φρεριέ είναι κλειστή',
  'shell.language': 'Γλώσσα',
  'shell.venueMissingTitle': 'Δεν έχει συνδεθεί χώρος με αυτόν τον λογαριασμό ακόμα.',
  'shell.venueMissingBody':
    'Δημιούργησε το webhook user.created του Clerk να δείχνει στο POST http://localhost:5000/api/v1/webhooks/clerk και μετά αποσυνδέσου και συνδέσου ξανά. Δες το README.md για λεπτομέρειες.',

  // -- Auth
  'auth.loadingSession': 'Φόρτωση της συνεδρίας σου…',

  // -- Badges
  'badge.statusPending': 'Σε αναμονή',
  'badge.statusStored': 'Αποθηκευμένο',
  'badge.statusCollected': 'Παραλήφθηκε',
  'badge.statusUnclaimed': 'Ξεχασμένο',
  'badge.eventLive': 'Ζωντανή',
  'badge.eventDraft': 'Πρόχειρη',
  'badge.eventClosed': 'Κλειστή',
  'badge.sourceGuest': 'QR επισκέπτη',
  'badge.sourceCounter': 'Στον πάγκο',
  'badge.all': 'Όλα',

  // -- Claim card
  'claim.guestTitle': 'Δελτίο επισκέπτη',
  'claim.created': 'Δημιουργήθηκε {when}',
  'claim.stored': 'Αποθηκεύτηκε {when}',
  'claim.collected': 'Παραλήφθηκε {when}',

  // -- Claim action errors (frontend-known API error codes)
  'claimErrors.fallback': 'Κάτι πήγε στραβά. Δοκίμασε ξανά.',
  'claimErrors.positionOccupied': 'Η θέση μόλις καταλήφθηκε — διάλεξε άλλη.',
  'claimErrors.noFreePosition': 'Δεν έχουν μείνει ελεύθερες θέσεις.',
  'claimErrors.eventNotOpen': 'Η φρεριέ δεν είναι ανοιχτή αυτή τη στιγμή.',
  'claimErrors.claimWrongState': 'Το δελτίο δεν είναι στη σωστή κατάσταση για αυτή την ενέργεια — ανανέωσε και δοκίμασε ξανά.',
  'claimErrors.claimNotFound': 'Αυτό το δελτίο δεν υπάρχει πια — ανανέωσε τη λίστα.',
  'claimErrors.positionNotFound': 'Αυτή η θέση δεν υπάρχει πια — ανανέωσε τη λίστα.',

  // -- Claim action modals
  'modal.storeTitle': 'Αποθήκευση δελτίου',
  'modal.storeButton': 'Αποθήκευση',
  'modal.storeNextFree': 'Αποθήκευση στην επόμενη ελεύθερη',
  'modal.moveTitle': 'Μετακίνηση δελτίου',
  'modal.moveButton': 'Μετακίνηση',
  'modal.moveIntro': 'Μετακίνησε το δελτίο από τη θέση {from} σε άλλη ελεύθερη θέση. Το δελτίο μένει αποθηκευμένο· τίποτα δεν αλλάζει για τον επισκέπτη.',
  'modal.moveUnavailable':
    'Η μετακίνηση δεν είναι διαθέσιμη στο API σου ακόμα. Πρόσθεσε το endpoint μετακίνησης σύμφωνα με το docs/move-endpoint.md — αυτό το παράθυρο θα δουλέψει αμέσως μετά.',

  // -- Generic errors
  'err.reachApi': 'Δεν ήταν δυνατή η επικοινωνία με το API του Amulock.',
  'err.eventAlreadyOpen': 'Υπάρχει ήδη άλλη ανοιχτή εκδήλωση. Κλείσε την πρώτα.',
  'err.eventWrongState': 'Αυτή η εκδήλωση δεν μπορεί πια να ανοίξει.',
  'err.eventClosedEdit': 'Δεν μπορείς να επεξεργαστείς κλειστές εκδηλώσεις.',
  'err.openEvent': 'Δεν ήταν δυνατό το άνοιγμα της εκδήλωσης.',
  'err.closeEvent': 'Δεν ήταν δυνατό το κλείσιμο της εκδήλωσης.',
  'err.renameVenue': 'Δεν ήταν δυνατή η μετονομασία του χώρου.',
  'err.loadCurrent': 'Δεν ήταν δυνατή η φόρτωση της τρέχουσας εκδήλωσης.',
  'err.loadClaims': 'Δεν ήταν δυνατή η φόρτωση των δελτίων.',
  'err.loadEvents': 'Δεν ήταν δυνατή η φόρτωση των εκδηλώσεων.',
  'err.loadEvent': 'Δεν ήταν δυνατή η φόρτωση της εκδήλωσης.',
  'err.loadPositions': 'Δεν ήταν δυνατή η φόρτωση των θέσεων.',
  'err.searchFailed': 'Η αναζήτηση απέτυχε.',
  'err.returnItems': 'Δεν ήταν δυνατή η επιστροφή των αντικειμένων.',
  'err.createClaim': 'Δεν ήταν δυνατή η δημιουργία του δελτίου.',
  'err.createPositions': 'Δεν ήταν δυνατή η δημιουργία των θέσεων.',

  // -- Flash messages
  'flash.venueRenamed': 'Ο χώρος μετονομάστηκε — οι επισκέπτες θα βλέπουν το νέο όνομα.',
  'flash.eventLiveNamed': '«{name}» είναι ζωντανή.',
  'flash.eventIsLive': 'Η εκδήλωση είναι ζωντανή.',
  'flash.eventClosedNamed': '«{name}» έκλεισε. Τα αποθηκευμένα δελτία είναι τώρα ξεχασμένα.',
  'flash.eventClosed': 'Η εκδήλωση έκλεισε. Τα αποθηκευμένα δελτία είναι τώρα ξεχασμένα και μπορούν ακόμα να επιστραφούν στην παραλαβή.',
  'flash.itemsReturned': 'Τα αντικείμενα επιστράφηκαν — η θέση {label} είναι πάλι ελεύθερη.',
  'flash.activated': 'Η θέση {label} ενεργοποιήθηκε.',
  'flash.deactivated': 'Η θέση {label} απενεργοποιήθηκε.',

  // -- Confirm dialogs
  'confirm.closeTitle': 'Κλείσιμο της εκδήλωσης;',
  'confirm.closeMessage':
    'Το κλείσιμο τερματίζει τη φρεριέ για αυτή την εκδήλωση. Τα αποθηκευμένα δελτία μένουν ως ξεχασμένα — τα αντικείμενα μπορούν ακόμα να επιστραφούν αργότερα στην παραλαβή. Τα δελτία σε αναμονή διαγράφονται.',
  'confirm.closeButton': 'Κλείσιμο εκδήλωσης',
  'confirm.returnTitle': 'Επιστροφή των αντικειμένων;',
  'confirm.returnMessage': 'Τα αντικείμενα της θέσης {label} επιστρέφονται στον επισκέπτη και η θέση απελευθερώνεται.',
  'confirm.returnItems': 'Επιστροφή αντικειμένων',

  // -- Dashboard
  'dash.title': 'Επισκόπηση',
  'dash.description': 'Ζωντανή εικόνα της φρεριές σου.',
  'dash.loadingVenue': 'Φόρτωση του χώρου σου…',
  'dash.openSince': 'Ανοιχτή από {when}',
  'dash.closedTitle': 'Η φρεριέ είναι κλειστή',
  'dash.closedBody': 'Άνοιξε μια εκδήλωση για να αρχίσεις να δέχεσαι αντικείμενα στην κατάθεση.',
  'dash.openName': 'Άνοιξε «{name}»',
  'dash.noDrafts': 'Δεν υπάρχουν πρόχειρες εκδηλώσεις — δημιούργησε νέα στη σελίδα Εκδηλώσεις.',
  'dash.venue': 'Χώρος',
  'dash.rename': 'Μετονομασία',
  'dash.venueQr': 'QR χώρου',
  'dash.nameYourVenue': 'Δώσε όνομα στον χώρο σου — το βλέπουν οι επισκέπτες στην οθόνη του δελτίου τους.',
  'dash.setupTitle': 'Ρύθμισε τον χώρο σου',
  'dash.step1Label': 'Δημιουργήθηκαν θέσεις',
  'dash.step1Action': 'Προσθήκη θέσεων',
  'dash.step2Label': 'Δημιουργήθηκε η πρώτη εκδήλωση',
  'dash.step2Action': 'Δημιουργία εκδήλωσης',
  'dash.step3Label': 'Ανοιχτή εκδήλωση',
  'dash.step3Action': 'Άνοιγμα εκδήλωσης',
  'dash.recentEvents': 'Πρόσφατες εκδηλώσεις',
  'dash.viewAll': 'Δες όλες →',
  'dash.noEvents': 'Δεν υπάρχουν εκδηλώσεις ακόμα.',
  'dash.freePositions': 'Ελεύθερες θέσεις',

  // -- Drop-off
  'dropoff.title': 'Κατάθεση',
  'dropoff.description': 'Σκάναρε το QR του επισκέπτη, διάλεξε ελεύθερη θέση, αποθήκευσε τα αντικείμενα.',
  'dropoff.openEventFirstTitle': 'Άνοιξε πρώτα μια εκδήλωση',
  'dropoff.openEventFirstBody': 'Οι καταθέσεις γίνονται μέσα σε ανοιχτή εκδήλωση. Δημιούργησε ή άνοιξε μια εκδήλωση και ξαναέλα εδώ.',
  'dropoff.goToEvents': 'Πήγαινε στις εκδηλώσεις',
  'dropoff.readingCode': 'Ανάγνωση του κωδικού…',
  'dropoff.storedAtPrefix': 'Αποθηκεύτηκε στη θέση',
  'dropoff.positionsStillFree': '{count} θέσεις ακόμα ελεύθερες.',
  'dropoff.scanNext': 'Σκάναρε τον επόμενο επισκέπτη',
  'dropoff.readyToStore': 'Έτοιμο για αποθήκευση',
  'dropoff.wrongEventNotice': 'Αυτό το δελτίο ανήκει σε άλλη εκδήλωση — δεν μπορεί να αποθηκευτεί στην τρέχουσα.',
  'dropoff.alreadyStoredNotice': 'Αποθηκευμένο ήδη στη θέση {label} — κατατέθηκε {when}.',
  'dropoff.unclaimedNotice': 'Αυτό το δελτίο ξέμεινε όταν έκλεισε η εκδήλωσή του. Τα αντικείμενα μπορούν ακόμα να επιστραφούν.',
  'dropoff.alreadyCollected': 'Έχει ήδη παραληφθεί {when}.',
  'dropoff.noClaimTitle': 'Δεν υπάρχει δελτίο πίσω από αυτόν τον κωδικό',
  'dropoff.noClaimBody':
    'Ο επισκέπτης δημιουργεί το δελτίο του σκανάροντας το QR του χώρου σου (Επισκόπηση → QR χώρου) με το κινητό του. Αν δεν έχει σήμα ή λειτουργούν κινητό, δημιούργησε το δελτίο εδώ στον πάγκο.',
  'dropoff.createAtCounter': 'Δημιουργία δελτίου στον πάγκο',
  'dropoff.couldNotRead': 'Δεν ήταν δυνατή η ανάγνωση του κωδικού.',
  'dropoff.entryAria': 'Πώς φτάνει ο επισκέπτης',
  'dropoff.scanQr': 'Σκανάρισμα QR',
  'dropoff.noQr': 'Χωρίς QR',
  'dropoff.returnItemsNow': 'Επιστροφή αντικειμένων τώρα',
  'dropoff.returnTitle': 'Επιστροφή των αντικειμένων τώρα;',
  'dropoff.returnMessage': 'Επιστρέφονται τα αντικείμενα της θέσης {label} και η θέση απελευθερώνεται.',
  'dropoff.storeAt': 'Αποθήκευση στη θέση {label}',
  'dropoff.storeNextFree': 'Αποθήκευση στην επόμενη ελεύθερη θέση',
  'dropoff.noFreePositions': 'Δεν υπάρχουν ελεύθερες θέσεις',
  'dropoff.manualNotice':
    'Για επισκέπτες χωρίς σήμα ή λειτουργούν κινητό: δημιούργησε το δελτίο εδώ, αποθήκευσέ το σαν οποιοδήποτε άλλο και βρες τον επισκέπτη από αυτό το στοιχείο στην παραλαβή.',
  'dropoff.guestPhone': 'Κινητό επισκέπτη',
  'dropoff.guestEmail': 'Email επισκέπτη',
  'dropoff.phoneInvalid': 'Συμπλήρωσε έγκυρο αριθμό τηλεφώνου, π.χ. +30 69 123 45 67.',
  'dropoff.emailInvalid': 'Συμπλήρωσε έγκυρη διεύθυνση email.',
  'dropoff.note': 'Σημείωση',
  'dropoff.noteHint': 'Προαιρετικό — μία γραμμή για τα αντικείμενα, π.χ. «μαύρο μπουφάν + κόκκινο κασκόλ».',
  'dropoff.storage': 'Αποθήκευση',
  'dropoff.storeNow': 'Αποθήκευση τώρα',
  'dropoff.leavePending': 'Να μείνει σε αναμονή',
  'dropoff.storeNowHint': 'Αποθήκευσε τα αντικείμενα αμέσως σε θέση που θα διαλέξεις (ή στην επόμενη ελεύθερη).',
  'dropoff.leavePendingHint': 'Άφησε το δελτίο σε αναμονή — αποθήκευσέ το αργότερα από εδώ ή από τη λίστα δελτίων της εκδήλωσης.',
  'dropoff.createClaim': 'Δημιουργία δελτίου',
  'dropoff.storedFlash': 'Το δελτίο αποθηκεύτηκε στη θέση {label}.',
  'dropoff.pendingFlash': 'Δημιουργήθηκε δελτίο σε αναμονή — αποθήκευσέ το παρακάτω.',

  // -- Pickup
  'pickup.title': 'Παραλαβή',
  'pickup.description': 'Σκάναρε το QR του επισκέπτη και επέστρεψε τα αντικείμενα — ή βρες τα από κινητό/email.',
  'pickup.storedNotice': 'Αποθηκευμένα στη θέση {label} — δώσε τα αντικείμενα πίσω στον επισκέπτη.',
  'pickup.unclaimedNotice': 'Ξεχασμένο — το δελτίο δεν παραλήφθηκε πριν κλείσει η εκδήλωσή του. Επιβεβαίωσε τον επισκέπτη και επέστρεψε τα αντικείμενα.',
  'pickup.pendingNotice': 'Δεν έχει αποθηκευτεί — δεν υπάρχει κάτι προς επιστροφή. Αποθήκευσε πρώτα τα αντικείμενα στην κατάθεση.',
  'pickup.collectedFooter': 'Έχει ήδη παραληφθεί — ο επισκέπτης παρέλαβε τα αντικείμενά του νωρίτερα.',
  'pickup.couldNotReadTitle': 'Δεν ήταν δυνατή η ανάγνωση του κωδικού',
  'pickup.noClaimBody': 'Αν ο επισκέπτης δεν έχει σήμα ή λειτουργούν κινητό, ψάξε το δελτίο του από κινητό ή email.',
  'pickup.searchByContact': 'Αναζήτηση από κινητό ή email',
  'pickup.findClaim': 'Εύρεση δελτίου',
  'pickup.entryAria': 'Πώς να βρεις το δελτίο',
  'pickup.phoneEmail': 'Κινητό / email',
  'pickup.searching': 'Αναζήτηση…',
  'pickup.resultsOne': '{count} δελτίο για {contact}.',
  'pickup.resultsMany': '{count} δελτία για {contact}.',
  'pickup.verifyIdentity': 'Επιβεβαίωσε την ταυτότητα του επισκέπτη πριν επιστρέψεις αντικείμενα.',
  'pickup.noClaimsTitle': 'Κανένα δελτίο',
  'pickup.noClaimsFor': 'Δεν βρέθηκαν δελτία για {type}. Τσέκαρέ το με τον επισκέπτη και δοκίμασε ξανά.',
  'pickup.searchScope': 'Πεδίο αναζήτησης',
  'pickup.thisEvent': 'Αυτή η εκδήλωση',
  'pickup.allEvents': 'Όλες οι εκδηλώσεις',
  'pickup.scopeEventHint': 'Μόνο δελτία της ανοιχτής εκδήλωσης.',
  'pickup.scopeAllHint': 'Όλες οι εκδηλώσεις του χώρου σου — χρήσιμο για αντικείμενα που ξέμειναν μετά το κλείσιμο.',
  'pickup.findClaims': 'Αναζήτηση δελτίων',
  'pickup.minChars': 'Συμπλήρωσε τουλάχιστον 3 χαρακτήρες.',
  'pickup.anotherEvent': 'Άλλη εκδήλωση',
  'pickup.goToDropoff': 'Πήγαινε στην κατάθεση',

  // -- Events
  'events.title': 'Εκδηλώσεις',
  'events.description': 'Δημιούργησε εκδηλώσεις και άνοιξε τη φρεριέ για τη βραδιά.',
  'events.newEvent': 'Νέα εκδήλωση',
  'events.noEventsTitle': 'Δεν υπάρχουν εκδηλώσεις ακόμα',
  'events.noEventsBody': 'Δημιούργησε την πρώτη σου εκδήλωση και άνοιξέ τη όταν ξεκινήσει η φρεριέ.',
  'events.createEvent': 'Δημιουργία εκδήλωσης',
  'events.loadingEvents': 'Φόρτωση εκδηλώσεων…',
  'events.starts': 'Αρχίζει {when}',
  'events.open': 'Άνοιγμα',
  'events.close': 'Κλείσιμο',

  // -- Event detail
  'eventDetail.title': 'Εκδήλωση',
  'eventDetail.loadingEvent': 'Φόρτωση εκδήλωσης…',
  'eventDetail.backToEvents': 'Πίσω στις εκδηλώσεις',
  'eventDetail.openEvent': 'Άνοιγμα εκδήλωσης',
  'eventDetail.closeEvent': 'Κλείσιμο εκδήλωσης',
  'eventDetail.claims': 'Δελτία',
  'eventDetail.oldestFirst': 'Παλαιότερα πρώτα',
  'eventDetail.refreshes': 'ανανεώνεται κάθε λίγα δευτερόλεπτα',
  'eventDetail.filterAria': 'Φιλτράρισμα δελτίων κατά κατάσταση',
  'eventDetail.noClaimsTitle': 'Δεν υπάρχουν δελτία ακόμα',
  'eventDetail.noClaimsBody': 'Τα δελτία εμφανίζονται εδώ όταν τα δημιουργούν οι επισκέπτες και αποθηκεύονται τα αντικείμενα από το προσωπικό.',
  'eventDetail.nothingHere': 'Τίποτα εδώ',
  'eventDetail.noClaimsForFilter': 'Δεν υπάρχουν {status} δελτία σε αυτή την εκδήλωση αυτή τη στιγμή.',
  'eventDetail.loadingClaims': 'Φόρτωση δελτίων…',

  // -- Positions
  'positions.title': 'Θέσεις',
  'positions.description': 'Οι ζώνες και οι θέσεις σου, με ζωντανή πληρότητα όσο είναι ανοιχτή μια εκδήλωση.',
  'positions.addPositions': 'Προσθήκη θέσεων',
  'positions.loadingPositions': 'Φόρτωση θέσεων…',
  'positions.zoneOne': '{count} ζώνη',
  'positions.zoneMany': '{count} ζώνες',
  'positions.positionCount': '{count} θέσεις',
  'positions.freeNow': '{count} ελεύθερες τώρα',
  'positions.noEventOpen': 'χωρίς ανοιχτή εκδήλωση',
  'positions.occupancyLive': 'Ζωντανή πληρότητα της «{name}» — ανανεώνεται κάθε λίγα δευτερόλεπτα. Πάτα μια θέση για λεπτομέρειες και ενέργειες.',
  'positions.occupancyClosed': 'Η πληρότητα εμφανίζεται εδώ όσο είναι ανοιχτή μια εκδήλωση. Πάτα μια θέση για να την ενεργοποιήσεις ή να την απενεργοποιήσεις.',
  'positions.positionTitle': 'Θέση {label}',
  'positions.occupiedNotice': 'Κατειλημμένη — υπάρχει αποθηκευμένο δελτίο εδώ.',
  'positions.free': 'Ελεύθερη — δεν υπάρχει αποθηκευμένο δελτίο εδώ.',
  'positions.freeRightNow': 'Ελεύθερη αυτή τη στιγμή — δεν υπάρχει αποθηκευμένο δελτίο εδώ.',
  'positions.inactive': 'Ανενεργή — κρύβεται από τις ελεύθερες θέσεις κατά τις εκδηλώσεις.',
  'positions.moveClaim': 'Μετακίνηση δελτίου',
  'positions.deactivate': 'Απενεργοποίηση',
  'positions.activate': 'Ενεργοποίηση',
  'positions.deactivateTitle': 'Απενεργοποίηση {label};',
  'positions.deactivateOccupied': 'Υπάρχει ακόμα αποθηκευμένο δελτίο εδώ. Η απενεργοποίηση κρύβει τη θέση από τις ελεύθερες — σκέψου να μετακινήσεις πρώτα το δελτίο.',
  'positions.deactivatePlain': 'Οι ανενεργές θέσεις κρύβονται από τις ελεύθερες κατά τις εκδηλώσεις. Μπορείς να τις ενεργοποιήσεις όποτε θέλεις.',
  'positions.createdOne': 'Δημιουργήθηκε 1 θέση.',
  'positions.createdMany': 'Δημιουργήθηκαν {count} θέσεις.',
  'positions.addTitle': 'Προσθήκη θέσεων',
  'positions.zoneLabel': 'Ζώνη',
  'positions.zoneHint': 'π.χ. A — άφησε κενό αν δεν χρησιμοποιείς ζώνες· οι ετικέτες τότε είναι απλώς ο αριθμός.',
  'positions.fromNumber': 'Από αριθμό',
  'positions.toNumber': 'Έως αριθμό',
  'positions.toHint': 'Προαιρετικό',
  'positions.rangeHint': 'Δημιουργεί θέσεις από τον «Από» έως τον «Έως» (συμπεριλαμβανομένων) στη ζώνη. Παράδειγμα: ζώνη A, 1–40 → A-1 … A-40.',
  'positions.fromError': 'Ο «Από» πρέπει να είναι 1 ή περισσότερο.',
  'positions.toError': 'Ο «Έως» πρέπει να είναι μεγαλύτερος ή ίσος με τον «Από».',
  'positions.createPositions': 'Δημιουργία θέσεων',
  'positions.positionExistsError': 'Κάποιες από αυτές τις θέσεις υπάρχουν ήδη σε αυτή τη ζώνη. Δοκίμασε άλλο εύρος.',

  // -- Position grid
  'grid.free': 'Ελεύθερη',
  'grid.occupied': 'Κατειλημμένη',
  'grid.inactive': 'Ανενεργή',
  'grid.noPositions': 'Δεν υπάρχουν θέσεις ακόμα. Πρόσθεσε θέσεις για να ξεκινήσεις.',
  'grid.zone': 'Ζώνη {zone}',
  'grid.positionsLabel': 'Θέσεις',
  'grid.freeFraction': '{free}/{total} ελεύθερες',
  'grid.cellOccupied': '{label} — κατειλημμένη',
  'grid.cellFree': '{label} — ελεύθερη',
  'grid.cellInactive': '{label} — ανενεργή',
  'grid.ariaOccupied': '{label}, κατειλημμένη',

  // -- Position picker
  'picker.selectedPosition': 'Θέση: {label}',
  'picker.nextFree': 'Επόμενη ελεύθερη: {label}',
  'picker.noFree': 'Δεν υπάρχουν ελεύθερες θέσεις',
  'picker.freeCount': '{count} ελεύθερες',
  'picker.tapHint': 'Πάτα μια ελεύθερη θέση για να τη διαλέξεις. Πάτα την ξανά για να γυρίσεις στην επόμενη ελεύθερη.',

  // -- QR scanner / token input
  'qr.paused': 'Η κάμερα είναι σε παύση',
  'qr.hint': 'Κράτα σταθερό το QR του επισκέπτη μέσα στο πλαίσιο.',
  'qr.switchCamera': 'Αλλαγή κάμερας',
  'qr.cameraDenied': 'Δεν δόθηκε πρόσβαση στην κάμερα. Επίτρεψε την πρόσβαση για αυτό το site ή πληκτρολόγησε τον κωδικό παρακάτω.',
  'qr.cameraNotFound': 'Δεν βρέθηκε κάμερα σε αυτή τη συσκευή. Πληκτρολόγησε τον κωδικό παρακάτω.',
  'qr.cameraFailed': 'Η κάμερα δεν μπόρεσε να ξεκινήσει. Πληκτρολόγησε τον κωδικό παρακάτω.',
  'qr.notClaimCode': 'Αυτό το QR δεν περιέχει κωδικό δελτίου Amulock.',
  'token.label': 'Ή πληκτρολόγησε τον κωδικό χειροκίνητα',
  'token.invalid': 'Αυτό δεν μοιάζει με κωδικό Amulock. Οι κωδικοί ξεκινούν με c_ ή v_ και έχουν 24 χαρακτήρες.',
  'token.lookUp': 'Αναζήτηση',

  // -- Venue QR modal
  'venueQr.title': 'QR κώδικας χώρου',
  'venueQr.description':
    'Οι επισκέπτες σκανάρουν αυτό το QR με το κινητό τους για να ανοίξουν το Amulock και να δημιουργήσουν το δελτίο τους πριν την κατάθεση. Τύπωσέ το και κράτα το ορατό στην είσοδο.',
  'venueQr.copyToken': 'Αντιγραφή token χώρου',
  'venueQr.download': 'Λήψη PNG',

  // -- Event form modal
  'eventForm.editTitle': 'Επεξεργασία εκδήλωσης',
  'eventForm.newTitle': 'Νέα εκδήλωση',
  'eventForm.name': 'Όνομα',
  'eventForm.namePlaceholder': 'π.χ. Σαββατόβραδο live',
  'eventForm.nameError': 'Δώσε όνομα στην εκδήλωση (1–120 χαρακτήρες).',
  'eventForm.startsAt': 'Αρχίζει',
  'eventForm.startsAtHint': 'Πότε αρχίζει η φρεριέ να δέχεται αντικείμενα.',
  'eventForm.offerText': 'Κείμενο προσφοράς',
  'eventForm.offerHint': 'Προαιρετικό — εμφανίζεται στους επισκέπτες στις οθόνες χώρου και δελτίου, π.χ. προσφορά ποτών.',
  'eventForm.offerPlaceholder': 'π.χ. Δείξε το για 10% έκπτωση στα cocktails',
  'eventForm.saveChanges': 'Αποθήκευση αλλαγών',
}

const TEXT = { en, el }

export type Lang = keyof typeof TEXT
export type TextKey = keyof typeof en
export type TParams = Record<string, string | number>

/** Signature of the `t` function returned by `useI18n`. */
export type TFunction = (key: TextKey, params?: TParams) => string

/** Same storage key as the guest app (storage is per-origin, so they never clash). */
const STORAGE_KEY = 'amulock-lang'

/** Saved choice → browser language (el*) → English, mirroring the guest app's getStartLanguage. */
function getStartLanguage(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'en' || saved === 'el') return saved
  } catch {
    // Storage unavailable (private mode etc.) — fall through to the browser language.
  }
  return navigator.language?.toLowerCase().startsWith('el') ? 'el' : 'en'
}

/** Replaces `{name}`-style placeholders in a template string. */
function interpolate(template: string, params?: TParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  )
}

// ---------------------------------------------------------------- provider

interface I18nContextValue {
  t: TFunction
  lang: Lang
  setLang: (lang: Lang) => void
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(getStartLanguage)

  // Keep the date/time formatters in sync (module-level locale in utils.ts).
  // Assigned during render so children format with the locale they render with.
  setActiveLocale(lang === 'el' ? 'el-GR' : 'en')

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Storage unavailable — the choice just won't persist.
    }
  }, [lang])

  const t = useCallback<TFunction>(
    (key, params) => interpolate(TEXT[lang][key] ?? key, params),
    [lang],
  )

  const value = { t, lang, setLang }

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) throw new Error('useI18n must be used within a LanguageProvider')
  return context
}

// ---------------------------------------------------------------- toggle

/** EL/EN pill toggle in the guest app's `seg--lang` style (ΕΛ · EN). */
export function LangToggle() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t('shell.language')} className="flex gap-1 rounded-full bg-basic/10 p-1">
      {(['el', 'en'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={lang === option}
          onClick={() => setLang(option)}
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase transition ${
            lang === option ? 'bg-basic text-cream' : 'text-basic/60 hover:text-basic'
          }`}
        >
          {option === 'el' ? 'ΕΛ' : 'EN'}
        </button>
      ))}
    </div>
  )
}
