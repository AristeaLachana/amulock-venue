import { createContext, useCallback, useContext, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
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
  'common.dismiss': 'Dismiss',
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
  'common.showAll': 'Show all {n}',

  // -- Navigation & shell
  'nav.dashboard': 'Dashboard',
  'nav.dropoff': 'Drop-off',
  'nav.pickup': 'Pickup',
  'nav.positions': 'Positions',
  'nav.events': 'Events',
  'shell.console': 'Venue console',
  'shell.live': 'Live · {name}',
  'shell.closed': 'Cloakroom closed',
  'shell.statusLoading': 'Checking…',
  'shell.language': 'Language',
  'shell.navMain': 'Main navigation',
  'shell.navMobile': 'Bottom navigation',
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
  'err.updatePosition': 'Could not update the position.',
  'err.eventCantDelete': 'This event can’t be deleted — close it first, or return its remaining items.',
  'err.eventNotFound': 'This event no longer exists.',
  'err.deleteEvent': 'Could not delete the event.',

  // -- Error boundary
  'error.title': 'Something went wrong',
  'error.body': 'This screen ran into an unexpected error. Reload the page to carry on.',
  'error.reload': 'Reload page',

  // -- Flash messages
  'flash.venueRenamed': 'Venue renamed — guests will see the new name.',
  'flash.eventLiveNamed': '“{name}” is live.',
  'flash.eventIsLive': 'Event is live.',
  'flash.eventClosedNamed': '“{name}” closed. Stored claims are now unclaimed.',
  'flash.eventClosed': 'Event closed. Stored claims are now unclaimed and can still be returned at pickup.',
  'flash.eventDeletedNamed': '“{name}” deleted.',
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
  'confirm.deleteEventTitle': 'Delete this event?',
  'confirm.deleteEventDraft': '“{name}” is deleted for good. It was never opened, so no claims are affected.',
  'confirm.deleteEventClosed': '“{name}” is deleted for good. It holds no claims, so nothing else is affected.',
  'confirm.deleteButton': 'Delete event',

  // -- Dashboard
  'dash.title': 'Dashboard',
  'dash.description': 'Live overview of your cloakroom.',
  'dash.loadingVenue': 'Loading your venue…',
  'dash.openSince': 'Open since {when}',
  'dash.closedTitle': 'The cloakroom is closed',
  'dash.closedBody': 'Open an event to start accepting items at drop-off.',
  'dash.openName': 'Open “{name}”',
  'dash.noDrafts': 'No draft events — create a new one on the Events page.',
  'dash.rename': 'Rename',
  'dash.nameYourVenue': 'Name your venue — it’s shown to guests on their claim screen.',
  'dash.setupTitle': 'Set up your venue',
  'dash.step1Label': 'Positions created',
  'dash.step1Action': 'Add positions',
  'dash.step2Label': 'First event created',
  'dash.step2Action': 'Create event',
  'dash.step3Label': 'First event opened',
  'dash.step3Action': 'Open an event',
  'dash.freePositions': 'Free positions',
  'dash.leftBehindTitle': 'Left behind',
  'dash.leftBehindOne': '1 item is still in the cloakroom from a past event.',
  'dash.leftBehindMany': '{count} items are still in the cloakroom from past events.',
  'dash.leftBehindLink': 'Find a guest at pickup →',
  'dash.queueTitle': 'Waiting at the counter',
  'dash.queueEmpty': 'No one is waiting.',
  'dash.queueSince': 'Waiting since {when}',
  'dash.queueAll': 'All claims →',
  'dash.occupancyTitle': 'Occupancy',
  'dash.occupancyTaken': '{occupied} of {total} positions taken',
  'dash.occupancyFull': 'Cloakroom is full — no free positions.',
  'dash.openGrid': 'Open grid →',
  'dash.plusMore': '+{n} more',

  // -- Account
  'account.title': 'Manage account',
  'account.yourDetails': 'Your details',
  'account.signOut': 'Sign out',
  'account.noEmail': 'No email on file',
  'account.venueFallback': 'Venue',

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
    'The guest creates their claim by scanning your venue QR (Account → Your QR code) with their phone. If they have no signal or working phone, create the claim here at the counter instead.',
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
  'dropoff.phoneInvalid': 'Enter the phone number in international format, e.g. +30 69 123 45 67.',
  'dropoff.emailInvalid': 'Enter a valid email address.',
  'dropoff.note': 'Note',
  'dropoff.noteHint': 'Optional — one line about the items, e.g. “black jacket + red scarf”.',
  'dropoff.notePlaceholder': 'e.g. black jacket + red scarf',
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
  'pickup.couldNotRead': 'Could not read the code.',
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
  'events.delete': 'Delete',

  // -- Event detail
  'eventDetail.title': 'Event',
  'eventDetail.loadingEvent': 'Loading event…',
  'eventDetail.backToEvents': 'Back to events',
  'eventDetail.openEvent': 'Open event',
  'eventDetail.closeEvent': 'Close event',
  'eventDetail.claims': 'Claims',
  'eventDetail.oldestFirst': 'Oldest first',
  'eventDetail.newestFirst': 'Newest first',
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

  // -- Position picker
  'picker.selectedPosition': 'Position: {label}',
  'picker.nextFree': 'Next free: {label}',
  'picker.noFree': 'No free positions',
  'picker.freeCount': '{count} free',
  'picker.tapHint': 'Tap a free position to choose it. Tap it again to go back to next-free.',

  // -- QR scanner / token input
  'qr.hint': 'Hold the guest’s QR code steady inside the frame.',
  'qr.switchCamera': 'Switch camera',
  'qr.retryCamera': 'Retry camera',
  'qr.cameraDenied': 'Camera access was denied. Allow camera access for this site, or type the code below.',
  'qr.cameraNotFound': 'No camera was found on this device. Type the code below instead.',
  'qr.cameraFailed': 'The camera could not start. Type the code below instead.',
  'qr.notClaimCode': 'That QR code doesn’t contain an Amulock claim code.',
  'token.label': 'Or type the code manually',
  'token.invalid': 'That does not look like an Amulock code. Codes start with c_ or v_ and are 24 characters long.',
  'token.lookUp': 'Look up',

  // -- Venue QR card
  'venueQr.title': 'Your QR code',
  'venueQr.description':
    'Guests scan this QR with their phone to open Amulock and create their claim before drop-off. Print it and keep it visible at the entrance.',
  'venueQr.copyToken': 'Copy venue token',
  'venueQr.download': 'Download PNG',
  'venueQr.scanTitle': 'Scan with your phone',
  'venueQr.scanBody': 'Get your cloakroom ticket — no app needed.',

  // -- Event form modal
  'eventForm.editTitle': 'Edit event',
  'eventForm.newTitle': 'New event',
  'eventForm.name': 'Name',
  'eventForm.namePlaceholder': 'e.g. Saturday live night',
  'eventForm.nameError': 'Give the event a name (1–120 characters).',
  'eventForm.startsAt': 'Starts at',
  'eventForm.startsAtHint': 'When the cloakroom starts accepting items.',
  'eventForm.startsAtError': 'Pick a valid start time.',
  'eventForm.offerText': 'Offer text',
  'eventForm.offerHint': 'Optional — shown to guests on the venue and claim screens, e.g. a drinks offer.',
  'eventForm.offerPlaceholder': 'e.g. Show this for 10% off cocktails',
  'eventForm.saveChanges': 'Save changes',

  // -- Landing page (public /)
  'landing.headerCta': 'Get started',
  'landing.heroEyebrow': 'Don’t leave anything behind!',
  'landing.heroTitle': 'Run your cloakroom without the paper tickets.',
  'landing.heroSub':
    'Guests scan your venue QR and register right on their phone — no app to install. Drop-off and pickup are a scan each, and every claim carries a contact for the things people leave behind.',
  'landing.heroPrimary': 'Start your venue',
  'landing.heroSecondary': 'Sign in',
  'landing.howTitle': 'How it works',
  'landing.howSubtitle': 'From the first coat to the last — three scans, no paper.',
  'landing.step1Title': 'Guests claim their ticket',
  'landing.step1Body':
    'They scan the venue QR and leave their phone or email on their own phone — no app to install. They instantly get a personal QR ticket to show at the counter.',
  'landing.step2Title': 'You scan at drop-off',
  'landing.step2Body':
    'Scan the guest’s ticket and the items go to a free position. An optional note rides along — “black jacket + red scarf”.',
  'landing.step3Title': 'Scan again at pickup',
  'landing.step3Body':
    'One scan hands the items back and frees the position. Something left behind? The claim’s contact is how you reach the guest.',
  'landing.featuresTitle': 'Made for the whole night',
  'landing.featuresSubtitle': 'Everything the counter needs, in one console.',
  'landing.featureOccupancyTitle': 'Live occupancy',
  'landing.featureOccupancyBody':
    'Zones and positions update live while an event is open — see at a glance how full the cloakroom is.',
  'landing.featureOfflineTitle': 'No-signal guests welcome',
  'landing.featureOfflineBody':
    'Create the claim at the counter and find the guest by phone or email at pickup — nobody waits because their phone has no signal.',
  'landing.featureEventsTitle': 'Events, open to close',
  'landing.featureEventsBody':
    'Open the cloakroom when the night starts, close it when it ends. Items left behind stay returnable.',
  'landing.featureNotesTitle': 'Claim notes',
  'landing.featureNotesBody':
    'A one-line note on every claim — “black jacket + red scarf” — so anyone at the counter knows what’s hanging where.',
  'landing.featureMoveTitle': 'Move claims',
  'landing.featureMoveBody':
    'Re-hang an item at another position in one tap — the claim moves, nothing changes for the guest.',
  'landing.featureQrTitle': 'Printable venue QR',
  'landing.featureQrBody':
    'One QR at the entrance. Print it, keep it visible, and every guest is one scan away from their ticket.',
  'landing.featurePrivacyTitle': 'Guest privacy',
  'landing.featurePrivacyBody':
    'Guests’ details are used only to notify them if something is left behind. No app, no accounts, no tracking.',
  'landing.consoleTitle': 'One console for the whole night',
  'landing.consoleSubtitle':
    'Drop-off, pickup and everything in between on one screen — live from the first coat to the last.',
  'landing.consoleBullet1': 'A live pill tells you at a glance whether the cloakroom is open.',
  'landing.consoleBullet2': 'The position grid shows free and occupied spots in real time.',
  'landing.consoleBullet3': 'Claims, notes and statuses are always a glance away.',
  'landing.ctaTitle': 'Open your cloakroom with Amulock tonight.',
  'landing.ctaBody':
    'Create your venue, add your positions, open your first event — you are minutes away from the first scan.',
  'landing.footerTagline': 'The digital cloakroom for venues and their guests.',
  'landing.footerCopyright': '© {year} Amulock. All rights reserved.',
  'landing.ticketWelcome': 'Welcome to The Old Post!',
  'landing.ticketTitle': 'You’re all set!',
  'landing.ticketText': 'Show this code at the counter.',
  'landing.mockLive': 'Live · Saturday night',
  'landing.mockNote': 'Black jacket + red scarf',
}

/** Greek must cover every English key — a missing string fails typecheck. */
const el: Record<keyof typeof en, string> = {
  // -- Common
  'common.loading': 'Φόρτωση…',
  'common.closeDialog': 'Κλείσιμο παραθύρου',
  'common.confirm': 'Επιβεβαίωση',
  'common.cancel': 'Ακύρωση',
  'common.dismiss': 'Απόκρυψη',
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
  'common.showAll': 'Εμφάνιση όλων ({n})',

  // -- Navigation & shell
  'nav.dashboard': 'Επισκόπηση',
  'nav.dropoff': 'Κατάθεση',
  'nav.pickup': 'Παραλαβή',
  'nav.positions': 'Θέσεις',
  'nav.events': 'Εκδηλώσεις',
  'shell.console': 'Κονσόλα διαχείρισης',
  'shell.live': 'Σε λειτουργία · {name}',
  'shell.closed': 'Η γκαρνταρόμπα είναι κλειστή',
  'shell.statusLoading': 'Έλεγχος…',
  'shell.language': 'Γλώσσα',
  'shell.navMain': 'Κύρια πλοήγηση',
  'shell.navMobile': 'Κάτω πλοήγηση',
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
  'claimErrors.eventNotOpen': 'Η γκαρνταρόμπα δεν είναι ανοιχτή αυτή τη στιγμή.',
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
  'err.updatePosition': 'Δεν ήταν δυνατή η ενημέρωση της θέσης.',
  'err.eventCantDelete': 'Αυτή η εκδήλωση δεν μπορεί να διαγραφεί — κλείσε την πρώτα ή επιστρέψε τα αντικείμενα που απομένουν.',
  'err.eventNotFound': 'Αυτή η εκδήλωση δεν υπάρχει πια.',
  'err.deleteEvent': 'Δεν ήταν δυνατή η διαγραφή της εκδήλωσης.',

  // -- Error boundary
  'error.title': 'Προέκυψε σφάλμα',
  'error.body': 'Αυτή η οθόνα αντιμετώπισε ένα απροσδόκητο σφάλμα. Ανανέωσε τη σελίδα για να συνεχίσεις.',
  'error.reload': 'Ανανέωση σελίδας',

  // -- Flash messages
  'flash.venueRenamed': 'Ο χώρος μετονομάστηκε — οι επισκέπτες θα βλέπουν το νέο όνομα.',
  'flash.eventLiveNamed': '«{name}» είναι ζωντανή.',
  'flash.eventIsLive': 'Η εκδήλωση είναι ζωντανή.',
  'flash.eventClosedNamed': '«{name}» έκλεισε. Τα αποθηκευμένα δελτία είναι τώρα ξεχασμένα.',
  'flash.eventClosed': 'Η εκδήλωση έκλεισε. Τα αποθηκευμένα δελτία είναι τώρα ξεχασμένα και μπορούν ακόμα να επιστραφούν στην παραλαβή.',
  'flash.eventDeletedNamed': 'Το «{name}» διαγράφηκε.',
  'flash.itemsReturned': 'Τα αντικείμενα επιστράφηκαν — η θέση {label} είναι πάλι ελεύθερη.',
  'flash.activated': 'Η θέση {label} ενεργοποιήθηκε.',
  'flash.deactivated': 'Η θέση {label} απενεργοποιήθηκε.',

  // -- Confirm dialogs
  'confirm.closeTitle': 'Κλείσιμο της εκδήλωσης;',
  'confirm.closeMessage':
    'Το κλείσιμο τερματίζει τη γκαρνταρόμπα για αυτή την εκδήλωση. Τα αποθηκευμένα δελτία μένουν ως ξεχασμένα — τα αντικείμενα μπορούν ακόμα να επιστραφούν αργότερα στην παραλαβή. Τα δελτία σε αναμονή διαγράφονται.',
  'confirm.closeButton': 'Κλείσιμο εκδήλωσης',
  'confirm.returnTitle': 'Επιστροφή των αντικειμένων;',
  'confirm.returnMessage': 'Τα αντικείμενα της θέσης {label} επιστρέφονται στον επισκέπτη και η θέση απελευθερώνεται.',
  'confirm.returnItems': 'Επιστροφή αντικειμένων',
  'confirm.deleteEventTitle': 'Διαγραφή αυτής της εκδήλωσης;',
  'confirm.deleteEventDraft': 'Το «{name}» διαγράφεται οριστικά. Δεν άνοιξε ποτέ, οπότε δεν επηρεάζονται δελτία.',
  'confirm.deleteEventClosed': 'Το «{name}» διαγράφεται οριστικά. Δεν έχει δελτία, οπότε τίποτα άλλο δεν επηρεάζεται.',
  'confirm.deleteButton': 'Διαγραφή εκδήλωσης',

  // -- Dashboard
  'dash.title': 'Επισκόπηση',
  'dash.description': 'Ζωντανή εικόνα της γκαρνταρόμπας σου.',
  'dash.loadingVenue': 'Φόρτωση του χώρου σου…',
  'dash.openSince': 'Ανοιχτή από {when}',
  'dash.closedTitle': 'Η γκαρνταρόμπα είναι κλειστή',
  'dash.closedBody': 'Άνοιξε μια εκδήλωση για να αρχίσεις να δέχεσαι αντικείμενα στην κατάθεση.',
  'dash.openName': 'Άνοιξε «{name}»',
  'dash.noDrafts': 'Δεν υπάρχουν πρόχειρες εκδηλώσεις — δημιούργησε νέα στη σελίδα Εκδηλώσεις.',
  'dash.rename': 'Μετονομασία',
  'dash.nameYourVenue': 'Δώσε όνομα στον χώρο σου — το βλέπουν οι επισκέπτες στην οθόνη του δελτίου τους.',
  'dash.setupTitle': 'Ρύθμισε τον χώρο σου',
  'dash.step1Label': 'Δημιουργήθηκαν θέσεις',
  'dash.step1Action': 'Προσθήκη θέσεων',
  'dash.step2Label': 'Δημιουργήθηκε η πρώτη εκδήλωση',
  'dash.step2Action': 'Δημιουργία εκδήλωσης',
  'dash.step3Label': 'Άνοιξε η πρώτη εκδήλωση',
  'dash.step3Action': 'Άνοιγμα εκδήλωσης',
  'dash.freePositions': 'Ελεύθερες θέσεις',
  'dash.leftBehindTitle': 'Ξεχασμένα',
  'dash.leftBehindOne': '1 αντικείμενο βρίσκεται ακόμα στη γκαρνταρόμπα από προηγούμενη εκδήλωση.',
  'dash.leftBehindMany': '{count} αντικείμενα βρίσκονται ακόμα στη γκαρνταρόμπα από προηγούμενες εκδηλώσεις.',
  'dash.leftBehindLink': 'Βρες έναν επισκέπτη στην παραλαβή →',
  'dash.queueTitle': 'Σε αναμονή στον πάγκο',
  'dash.queueEmpty': 'Δεν περιμένει κανείς.',
  'dash.queueSince': 'Σε αναμονή από {when}',
  'dash.queueAll': 'Όλα τα δελτία →',
  'dash.occupancyTitle': 'Πληρότητα',
  'dash.occupancyTaken': '{occupied} από {total} θέσεις κατειλημμένες',
  'dash.occupancyFull': 'Η γκαρνταρόμπα είναι γεμάτη — δεν υπάρχουν ελεύθερες θέσεις.',
  'dash.openGrid': 'Άνοιγμα πλέγματος →',
  'dash.plusMore': '+{n} ακόμα',

  // -- Account
  'account.title': 'Διαχείριση λογαριασμού',
  'account.yourDetails': 'Τα στοιχεία σου',
  'account.signOut': 'Αποσύνδεση',
  'account.noEmail': 'Χωρίς email',
  'account.venueFallback': 'Χώρος',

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
    'Ο επισκέπτης δημιουργεί το δελτίο του σκανάροντας το QR του χώρου σου (Λογαριασμός → Ο QR κώδικός σου) με το κινητό του. Αν δεν έχει σήμα ή λειτουργούν κινητό, δημιούργησε το δελτίο εδώ στον πάγκο.',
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
  'dropoff.phoneInvalid': 'Συμπλήρωσε τον αριθμό σε διεθνή μορφή, π.χ. +30 69 123 45 67.',
  'dropoff.emailInvalid': 'Συμπλήρωσε έγκυρη διεύθυνση email.',
  'dropoff.note': 'Σημείωση',
  'dropoff.noteHint': 'Προαιρετικό — μία γραμμή για τα αντικείμενα, π.χ. «μαύρο μπουφάν + κόκκινο κασκόλ».',
  'dropoff.notePlaceholder': 'π.χ. μαύρο μπουφάν + κόκκινο κασκόλ',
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
  'pickup.couldNotRead': 'Δεν ήταν δυνατή η ανάγνωση του κωδικού.',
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
  'pickup.anotherEvent': 'Άλλη εκδήλωση',
  'pickup.goToDropoff': 'Πήγαινε στην κατάθεση',

  // -- Events
  'events.title': 'Εκδηλώσεις',
  'events.description': 'Δημιούργησε εκδηλώσεις και άνοιξε τη γκαρνταρόμπα για τη βραδιά.',
  'events.newEvent': 'Νέα εκδήλωση',
  'events.noEventsTitle': 'Δεν υπάρχουν εκδηλώσεις ακόμα',
  'events.noEventsBody': 'Δημιούργησε την πρώτη σου εκδήλωση και άνοιξέ τη όταν ξεκινήσει η γκαρνταρόμπα.',
  'events.createEvent': 'Δημιουργία εκδήλωσης',
  'events.loadingEvents': 'Φόρτωση εκδηλώσεων…',
  'events.starts': 'Αρχίζει {when}',
  'events.open': 'Άνοιγμα',
  'events.close': 'Κλείσιμο',
  'events.delete': 'Διαγραφή',

  // -- Event detail
  'eventDetail.title': 'Εκδήλωση',
  'eventDetail.loadingEvent': 'Φόρτωση εκδήλωσης…',
  'eventDetail.backToEvents': 'Πίσω στις εκδηλώσεις',
  'eventDetail.openEvent': 'Άνοιγμα εκδήλωσης',
  'eventDetail.closeEvent': 'Κλείσιμο εκδήλωσης',
  'eventDetail.claims': 'Δελτία',
  'eventDetail.oldestFirst': 'Παλαιότερα πρώτα',
  'eventDetail.newestFirst': 'Νεότερα πρώτα',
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

  // -- Position picker
  'picker.selectedPosition': 'Θέση: {label}',
  'picker.nextFree': 'Επόμενη ελεύθερη: {label}',
  'picker.noFree': 'Δεν υπάρχουν ελεύθερες θέσεις',
  'picker.freeCount': '{count} ελεύθερες',
  'picker.tapHint': 'Πάτα μια ελεύθερη θέση για να τη διαλέξεις. Πάτα την ξανά για να γυρίσεις στην επόμενη ελεύθερη.',

  // -- QR scanner / token input
  'qr.hint': 'Κράτα σταθερό το QR του επισκέπτη μέσα στο πλαίσιο.',
  'qr.switchCamera': 'Αλλαγή κάμερας',
  'qr.retryCamera': 'Επανάληψη κάμερας',
  'qr.cameraDenied': 'Δεν δόθηκε πρόσβαση στην κάμερα. Επίτρεψε την πρόσβαση για αυτό το site ή πληκτρολόγησε τον κωδικό παρακάτω.',
  'qr.cameraNotFound': 'Δεν βρέθηκε κάμερα σε αυτή τη συσκευή. Πληκτρολόγησε τον κωδικό παρακάτω.',
  'qr.cameraFailed': 'Η κάμερα δεν μπόρεσε να ξεκινήσει. Πληκτρολόγησε τον κωδικό παρακάτω.',
  'qr.notClaimCode': 'Αυτό το QR δεν περιέχει κωδικό δελτίου Amulock.',
  'token.label': 'Ή πληκτρολόγησε τον κωδικό χειροκίνητα',
  'token.invalid': 'Αυτό δεν μοιάζει με κωδικό Amulock. Οι κωδικοί ξεκινούν με c_ ή v_ και έχουν 24 χαρακτήρες.',
  'token.lookUp': 'Αναζήτηση',

  // -- Venue QR card
  'venueQr.title': 'Ο QR κώδικός σου',
  'venueQr.description':
    'Οι επισκέπτες σκανάρουν αυτό το QR με το κινητό τους για να ανοίξουν το Amulock και να δημιουργήσουν το δελτίο τους πριν την κατάθεση. Τύπωσέ το και κράτα το ορατό στην είσοδο.',
  'venueQr.copyToken': 'Αντιγραφή token χώρου',
  'venueQr.download': 'Λήψη PNG',
  'venueQr.scanTitle': 'Σκάναρε με το κινητό σου',
  'venueQr.scanBody': 'Πάρε το δελτίο της γκαρνταρόμπας σου — χωρίς εφαρμογή.',

  // -- Event form modal
  'eventForm.editTitle': 'Επεξεργασία εκδήλωσης',
  'eventForm.newTitle': 'Νέα εκδήλωση',
  'eventForm.name': 'Όνομα',
  'eventForm.namePlaceholder': 'π.χ. Σαββατόβραδο live',
  'eventForm.nameError': 'Δώσε όνομα στην εκδήλωση (1–120 χαρακτήρες).',
  'eventForm.startsAt': 'Αρχίζει',
  'eventForm.startsAtHint': 'Πότε αρχίζει η γκαρνταρόμπα να δέχεται αντικείμενα.',
  'eventForm.startsAtError': 'Διάλεξε έγκυρη ώρα έναρξης.',
  'eventForm.offerText': 'Κείμενο προσφοράς',
  'eventForm.offerHint': 'Προαιρετικό — εμφανίζεται στους επισκέπτες στις οθόνες χώρου και δελτίου, π.χ. προσφορά ποτών.',
  'eventForm.offerPlaceholder': 'π.χ. Δείξε το για 10% έκπτωση στα cocktails',
  'eventForm.saveChanges': 'Αποθήκευση αλλαγών',

  // -- Landing page (public /)
  'landing.headerCta': 'Ξεκίνα',
  'landing.heroEyebrow': 'Μην ξεχνάς τίποτα πίσω!',
  'landing.heroTitle': 'Διαχειρίσου τη γκαρνταρόμπα σου χωρίς χάρτινα δελτία.',
  'landing.heroSub':
    'Οι επισκέπτες σκανάρουν το QR του χώρου και δηλώνουν στοιχεία από το κινητό τους — χωρίς εγκατάσταση εφαρμογής. Κατάθεση και παραλαβή γίνονται με ένα σκαν, και κάθε δελτίο κουβαλά τρόπο να βρεις όποιον ξέχασε κάτι.',
  'landing.heroPrimary': 'Δημιούργησε τον χώρο σου',
  'landing.heroSecondary': 'Σύνδεση',
  'landing.howTitle': 'Πώς δουλεύει',
  'landing.howSubtitle': 'Από το πρώτο παλτό έως το τελευταίο — τρία σκαναρίσματα, καθόλου χαρτί.',
  'landing.step1Title': 'Ο επισκέπτης παίρνει το δελτίο του',
  'landing.step1Body':
    'Σκανάρει το QR του χώρου και αφήνει κινητό ή email από το δικό του τηλέφωνο — χωρίς εγκατάσταση. Παίρνει αμέσως το προσωπικό του QR δελτίο να το δείξει στον πάγκο.',
  'landing.step2Title': 'Εσύ σκανάρεις στην κατάθεση',
  'landing.step2Body':
    'Σκάναρε το δελτίο και τα αντικείμενα πάνε σε ελεύθερη θέση, με προαιρετική σημείωση — «μαύρο μπουφάν + κόκκινο κασκόλ».',
  'landing.step3Title': 'Σκανάρεις ξανά στην παραλαβή',
  'landing.step3Body':
    'Ένα σκαν επιστρέφει τα αντικείμενα και απελευθερώνει τη θέση. Ξέμεινε κάτι; Το στοιχείο επικοινωνίας του δελτίου είναι ο τρόπος να βρεις τον επισκέπτη.',
  'landing.featuresTitle': 'Φτιαγμένο για όλη τη βραδιά',
  'landing.featuresSubtitle': 'Ό,τι χρειάζεται ο πάγκος, σε μία κονσόλα.',
  'landing.featureOccupancyTitle': 'Ζωντανή πληρότητα',
  'landing.featureOccupancyBody':
    'Ζώνες και θέσεις ενημερώνονται ζωντανά όσο είναι ανοιχτή μια εκδήλωση — βλέπεις με μια ματιά πόσο γεμάτη είναι η γκαρνταρόμπα.',
  'landing.featureOfflineTitle': 'Και επισκέπτες χωρίς σήμα',
  'landing.featureOfflineBody':
    'Δημιούργησε το δελτίο στον πάγκο και βρες τον επισκέπτη από κινητό ή email στην παραλαβή — κανείς δεν περιμένει επειδή δεν έχει σήμα.',
  'landing.featureEventsTitle': 'Εκδηλώσεις, από άνοιγμα σε κλείσιμο',
  'landing.featureEventsBody':
    'Άνοιξε τη γκαρνταρόμπα όταν ξεκινά η βραδιά και κλείσε την όταν τελειώνει. Όσα ξεχαστούν μένουν επιστρέψιμα.',
  'landing.featureNotesTitle': 'Σημειώσεις δελτίων',
  'landing.featureNotesBody':
    'Μία γραμμή σημείωσης σε κάθε δελτίο — «μαύρο μπουφάν + κόκκινο κασκόλ» — ώστε όποιος είναι στον πάγκο να ξέρει τι κρέμεται πού.',
  'landing.featureMoveTitle': 'Μετακίνηση δελτίων',
  'landing.featureMoveBody':
    'Ξανακρέμασε ένα αντικείμενο σε άλλη θέση με ένα πάτημα — το δελτίο μετακινείται, τίποτα δεν αλλάζει για τον επισκέπτη.',
  'landing.featureQrTitle': 'Εκτυπώσιμο QR χώρου',
  'landing.featureQrBody':
    'Ένα QR για την είσοδο. Τύπωσέ το, κράτα το ορατό, και κάθε επισκέπτης απέχει ένα σκαν από το δελτίο του.',
  'landing.featurePrivacyTitle': 'Ιδιωτικότητα επισκεπτών',
  'landing.featurePrivacyBody':
    'Τα στοιχεία των επισκεπτών χρησιμοποιούνται μόνο για ειδοποίηση αν κάτι ξεχαστεί. Χωρίς εφαρμογή, χωρίς λογαριασμούς, χωρίς παρακολούθηση.',
  'landing.consoleTitle': 'Μία κονσόλα για όλη τη βραδιά',
  'landing.consoleSubtitle':
    'Κατάθεση, παραλαβή και ό,τι βρίσκεται μεταξύ τους σε μία οθόνη — ζωντανά από το πρώτο παλτό έως το τελευταίο.',
  'landing.consoleBullet1': 'Το ζωντανό σήμα δείχνει με μια ματιά αν η γκαρνταρόμπα είναι ανοιχτή.',
  'landing.consoleBullet2': 'Το πλέγμα θέσεων δείχνει ελεύθερες και κατειλημμένες θέσεις σε πραγματικό χρόνο.',
  'landing.consoleBullet3': 'Δελτία, σημειώσεις και καταστάσεις, πάντα με μια ματιά.',
  'landing.ctaTitle': 'Άνοιξε τη γκαρνταρόμπα σου με το Amulock απόψε.',
  'landing.ctaBody':
    'Δημιούργησε τον χώρο σου, πρόσθεσε τις θέσεις σου, άνοιξε την πρώτη σου εκδήλωση — είσαι λεπτά μακριά από το πρώτο σκαν.',
  'landing.footerTagline': 'Η ψηφιακή γκαρνταρόμπα για χώρους και τους επισκέπτες τους.',
  'landing.footerCopyright': '© {year} Amulock. Με επιφύλαξη παντός δικαιώματος.',
  'landing.ticketWelcome': 'Καλώς ορίσατε στο The Old Post!',
  'landing.ticketTitle': 'Όλα έτοιμα!',
  'landing.ticketText': 'Δείξε αυτόν τον κωδικό στον πάγκο.',
  'landing.mockLive': 'Ζωντανή · Σαββατόβραδο',
  'landing.mockNote': 'Μαύρο μπουφάν + κόκκινο κασκόλ',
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

/** EL/EN pill toggle in the guest app's `seg--lang` style (ΕΛ · EN).
 *  Same radiogroup semantics as `Segmented` (roving tabindex, arrow keys wrap). */
export function LangToggle({ onDark = false }: { onDark?: boolean }) {
  const { lang, setLang, t } = useI18n()
  const activeClasses = onDark ? 'bg-gold text-basic' : 'bg-basic text-cream'
  const inactiveClasses = onDark ? 'text-cream/60 hover:text-gold' : 'text-basic/60 hover:text-basic'
  const options = ['el', 'en'] as const
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([])
  const selected = options.findIndex((option) => option === lang)

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let next: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (selected + 1) % options.length
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (selected - 1 + options.length) % options.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = options.length - 1
    if (next === null) return
    event.preventDefault()
    setLang(options[next]!)
    buttonRefs.current[next]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={t('shell.language')}
      onKeyDown={handleKeyDown}
      className={`flex gap-1 rounded-full p-1 ${onDark ? 'bg-surface' : 'bg-basic/10'}`}
    >
      {options.map((option, index) => (
        <button
          key={option}
          ref={(el) => { buttonRefs.current[index] = el }}
          type="button"
          role="radio"
          aria-checked={lang === option}
          tabIndex={lang === option ? 0 : -1}
          onClick={() => setLang(option)}
          className={`rounded-full px-3 py-1 text-xs font-bold uppercase transition ${
            lang === option ? activeClasses : inactiveClasses
          }`}
        >
          {option === 'el' ? 'ΕΛ' : 'EN'}
        </button>
      ))}
    </div>
  )
}
