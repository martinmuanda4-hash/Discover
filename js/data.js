/* Données d'exemple : 4 lieux fictifs. La vraie base (PostgreSQL) viendra ensuite. */
(function () {
  'use strict';
  const D = (window.Discover = window.Discover || {});

  D.norm = (s) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');

  D.COMMUNES = [
    'Bandalungwa', 'Barumbu', 'Bumbu', 'Gombe', 'Kalamu', 'Kasa-Vubu',
    'Kimbanseke', 'Kinshasa', 'Kintambo', 'Kisenso', 'Lemba', 'Limete',
    'Lingwala', 'Makala', 'Maluku', 'Masina', 'Matete', 'Mont-Ngafula',
    'Ndjili', 'Ngaba', 'Ngaliema', 'Ngiri-Ngiri', 'Nsele', 'Selembao'
  ];
  D.TYPES = ['Restaurant', 'Bar', 'Lounge', 'Café', 'Loisirs', 'Boîte'];
  D.VIBES = ['Calme', 'Romantique', 'Chic', 'Chill', 'Festive', 'Familiale', 'Business'];
  D.ACCESS = { facile: 'Facile', moderee: 'Modérée', premium: 'Premium' };
  D.RESERVATION = {
    libre: 'Accès libre',
    conseillee: 'Réservation conseillée',
    obligatoire: 'Sur réservation'
  };

  /* map = position sur le plan stylisé (viewBox 390 x 680) ; scheme = couleur de la vignette */
  D.PLACES = [
    {
      id: 'jardin-du-fleuve',
      name: 'Le Jardin du Fleuve',
      type: 'Restaurant',
      commune: 'Limete',
      priceMin: 15,
      priceMax: 25,
      vibes: ['Chill', 'Calme'],
      reservation: 'conseillee',
      reservationNote: 'le week-end',
      access: 'facile',
      hours: 'Mar. – dim. · 11h – 23h',
      amenities: ['Parking', 'Gardiennage', 'Accès facile'],
      desc: 'Une terrasse ombragée, simple et rassurante, accessible en taxi-bus depuis le centre de Limete. On y vient en groupe, sans se ruiner.',
      verifiedAt: '2026-11-12',
      contact: { whatsapp: null, phone: null },
      map: { x: 150, y: 330 },
      scheme: 2
    },
    {
      id: 'terrasse-des-amis',
      name: 'Terrasse des Amis',
      type: 'Lounge',
      commune: 'Ngaliema',
      priceMin: 10,
      priceMax: 20,
      vibes: ['Chill', 'Festive'],
      reservation: 'obligatoire',
      reservationNote: '',
      access: 'moderee',
      hours: 'Tous les jours · 16h – 01h',
      amenities: ['Parking', 'Terrasse'],
      desc: 'Un lounge à ciel ouvert pour finir la semaine entre amis, avec cocktails et grillades à prix doux.',
      verifiedAt: '2026-11-05',
      contact: { whatsapp: null, phone: null },
      map: { x: 90, y: 240 },
      scheme: 0
    },
    {
      id: 'chez-tantine',
      name: 'Chez Tantine',
      type: 'Restaurant',
      commune: 'Matete',
      priceMin: 10,
      priceMax: 15,
      vibes: ['Calme', 'Familiale'],
      reservation: 'libre',
      reservationNote: '',
      access: 'facile',
      hours: 'Lun. – sam. · 10h – 22h',
      amenities: ['Cuisine locale', 'Accès facile'],
      desc: 'Cuisine locale généreuse dans une ambiance détendue. Accès libre, sans réservation.',
      verifiedAt: '2026-10-28',
      contact: { whatsapp: null, phone: null },
      map: { x: 240, y: 400 },
      scheme: 1
    },
    {
      id: 'le-belvedere',
      name: 'Le Belvédère',
      type: 'Lounge',
      commune: 'Lemba',
      priceMin: 15,
      priceMax: 20,
      vibes: ['Chill', 'Romantique'],
      reservation: 'conseillee',
      reservationNote: 'en soirée',
      access: 'moderee',
      hours: 'Mer. – dim. · 15h – 23h',
      amenities: ['Vue dégagée', 'Parking'],
      desc: 'Une vue dégagée sur la ville, parfaite au coucher du soleil. Les prix sont à reconfirmer.',
      verifiedAt: '2026-06-20',
      contact: { whatsapp: null, phone: null },
      map: { x: 300, y: 290 },
      scheme: 3
    }
  ];

  D.byId = (id) => D.PLACES.find((p) => p.id === id);

  /* Règle d'or du cahier des charges : tout prix porte une date de vérification.
     Au-delà de 90 jours, la fiche passe en « À confirmer ». */
  D.status = (p) => {
    if (!p.verifiedAt) return { ok: false, days: null, label: 'À confirmer' };
    const days = Math.floor((Date.now() - new Date(p.verifiedAt).getTime()) / 86400000);
    return { ok: days <= 90, days, label: days <= 90 ? 'Vérifié' : 'À confirmer' };
  };
  D.fmtDate = (iso) =>
    new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  D.price = (p) => `${p.priceMin}–${p.priceMax} $`;
})();
