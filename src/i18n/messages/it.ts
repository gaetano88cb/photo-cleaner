import type { Messages } from '../messages';

/** Italiano. */
export const it: Messages = {
  appName: 'Photo Cleaner',
  screens: {
    sort: 'Smista',
    filter: 'Filtri',
    review: 'Revisione',
  },
  kinds: {
    all: 'Tutto',
    photo: 'Foto',
    video: 'Video',
    screenshot: 'Screenshot',
  },
  permission: {
    title: "Consenti l'accesso alle tue foto",
    body: 'Photo Cleaner ti mostra le foto una alla volta per smistarle. Niente lascia il telefono e niente viene eliminato finché non rivedi e confermi.',
    allow: "Consenti l'accesso",
    openSettings: 'Apri Impostazioni',
  },
  library: {
    loading: 'Lettura della libreria…',
    loadFailed: 'Impossibile leggere le foto.',
    tryAgain: 'Riprova',
    limited: 'Hai dato accesso solo ad alcuni elementi. Scegline altri',
  },
  dashboard: {
    percentSorted: '{percent}% smistato',
    ringCaption: 'smistato',
    eyebrow: 'LA TUA LIBRERIA',
    sortedCaption: 'foto e video smistati',
    allSorted: 'Tutto smistato 🎉',
    start: 'Inizia a smistare',
    continue: 'Continua a smistare',
    left: { one: 'ne manca {count}', other: 'ne mancano {count}' },
    legend: { keep: 'Tenute', delete: 'Da eliminare', skip: 'Saltate' },
    tiles: { keep: 'Tenute', delete: 'Da eliminare', skip: 'Saltate', unseen: 'Non ancora viste' },
    tileLabel: '{label}: {value}',
    reviewAndDelete: {
      one: 'Rivedi ed elimina {count} elemento',
      other: 'Rivedi ed elimina {count} elementi',
    },
    byType: 'Per tipo',
    kindAllSorted: { one: '{count} smistato', other: 'Tutti i {count} smistati' },
    kindLeft: '{left} da smistare su {total}',
    kindHintSorted: 'Mostra le tue scelte per questo tipo',
    kindHintSort: 'Smista solo questo tipo',
  },
  filters: {
    show: 'Mostra',
    month: 'Mese',
    allMonths: 'Tutti i mesi',
    noDate: 'Senza data',
    everything: 'Tutte le foto e i video',
    monthAllSorted: { one: '{count} smistato', other: 'Tutti i {count} smistati' },
    monthLeft: '{left} da smistare su {total}',
  },
  swipe: {
    review: 'Rivedi',
    reviewCount: 'Rivedi ({count})',
    progress: '{sorted} di {total} smistati',
    keepCount: '{count} da tenere',
    deleteCount: '{count} da eliminare',
    skipCount: '{count} saltate',
    nothingHere: 'Niente da mostrare',
    noMatch: 'Nessuna foto o video corrisponde a questo filtro.',
    allSorted: 'Tutto smistato 🎉',
    markedForDeletion: {
      one: '{count} elemento è segnato da eliminare.',
      other: '{count} elementi sono segnati da eliminare.',
    },
    reviewAndDelete: 'Rivedi ed elimina',
  },
  actions: {
    keep: 'Tieni',
    delete: 'Elimina',
    skip: 'Salta',
    undo: 'Annulla',
  },
  stamps: {
    keep: 'TIENI',
    delete: 'ELIMINA',
    skip: 'SALTA',
  },
  media: {
    screenshot: 'Screenshot',
  },
  review: {
    delete: {
      title: 'Revisione',
      hint: 'Tocca un elemento per tenerlo. Toccalo di nuovo per segnarlo da eliminare.',
      emptyTitle: 'Niente da eliminare',
      empty: 'Scorri a sinistra le foto che non vuoi, poi torna qui.',
    },
    keep: {
      title: 'Tenute',
      hint: 'Tocca un elemento per segnarlo da eliminare. Toccalo di nuovo per tenerlo.',
      emptyTitle: 'Ancora niente di tenuto',
      empty: 'Scorri a destra le foto che vuoi tenere.',
    },
    skip: {
      title: 'Saltate',
      hint: 'Tocca un elemento per segnarlo da eliminare. Toccalo di nuovo per tenerlo.',
      emptyTitle: 'Niente di saltato',
      empty: 'Scorri in alto una foto per decidere più tardi.',
    },
    kindHint: 'Tocca un elemento per passare da tieni a elimina.',
    kindEmptyTitle: {
      photo: 'Nessuna foto',
      video: 'Nessun video',
      screenshot: 'Nessuno screenshot',
    },
    kindEmpty: {
      photo: 'Non ci sono foto nella tua libreria.',
      video: 'Non ci sono video nella tua libreria.',
      screenshot: 'Non ci sono screenshot nella tua libreria.',
    },
    deleteButton: { one: 'Elimina {count} elemento', other: 'Elimina {count} elementi' },
    recentlyDeleted: 'Gli elementi eliminati restano in Eliminati di recente per 30 giorni.',
    notAllDeleted: {
      one: '{count} elemento su {total} non è stato eliminato da Foto. È ancora segnato, quindi puoi riprovare.',
      other:
        '{count} elementi su {total} non sono stati eliminati da Foto. Sono ancora segnati, quindi puoi riprovare.',
    },
    markedSummary: '{count} da eliminare · Rivedi',
    badge: {
      delete: 'Da eliminare. Tocca per tenere',
      keep: 'Tenuta. Tocca per eliminare',
      skip: 'Saltata. Tocca per eliminare',
    },
  },
};
