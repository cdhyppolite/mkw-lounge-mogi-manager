export default {
	_meta: {
		name: 'Français',
		dir: 'ltr',
		code: 'fr'
	},

	text: {
		title: "Mogi Manager MKW",
		loading: "Chargement…",
		processing: "Traitement…",
		save: "Enregistrer",
		confirm: "Confirmer",
		cancel: "Annuler",
		blank: "—",
		settings: {
			title: "Paramètres",
			gameModeDescription: "Choisir le mode jeu",
			forceManualResolveIfSimilar: "Demander la résolution manuelle des noms similaires",
			forceManualResolveIfSimilarDescription: "Vous demander de choisir lorsqu'un nom peut correspondre à plusieurs joueurs.",
			teamOcrDescription: "À désactiver si vous jouez dans un format où les équipes peuvent être activées, mais ne le sont pas."
		},
		statsSettings: {
			button: "📊 Serveur de stats",
			buttonDescription: "Configurer le serveur de stats facultatif et le partage de données.",
			title: "📊 Serveur de stats",
			description: "Facultatif. Envoyer chaque mogi terminé (liste, résultats et circuits — sans captures d'écran) à votre serveur MKW Advanced Stats. Ces paramètres sont stockés uniquement dans ce navigateur. Laissez l'URL vide pour désactiver l'envoi.",
			serverUrl: "URL du serveur",
			uploadToken: "Jeton d'envoi",
			playerId: "Votre identifiant Lounge",
			optional: "facultatif",
			show: "Afficher",
			hide: "Masquer",
			showToken: "Afficher le jeton",
			hideToken: "Masquer le jeton",
			labelTracks: "Étiqueter les circuits après chaque mogi",
			labelingDefault: "(activé par défaut si un serveur de stats est configuré)",
			liveRecognition: "Reconnaître le circuit de chaque course et suggérer le suivant",
			liveRecognitionHint: "(nécessite le serveur ; charge un modèle d'image d'environ 14 Mo une fois)",
			testConnection: "Tester la connexion",
			testing: "Test en cours…",
			enterUrlFirst: "Saisissez d'abord l'URL d'un serveur.",
			tracksLoaded: "{count} circuits chargés",
			tracksUnavailable: "impossible de charger /api/tracks",
			retryNow: "Envoyer / réessayer",
			downloadAll: "Tout télécharger",
			discard: "Supprimer",
			save: "Enregistrer",
			cancel: "Annuler",
			saved: "Paramètres de stats enregistrés",
			connected: "Connecté à {server} ✓",
			tokenRejected: "Serveur contacté, mais le jeton d'envoi a été refusé.",
			schemaUnsupported: "Le serveur n'accepte pas schemaVersion 1 (versions acceptées : {versions}).",
			unexpectedResponse: "Réponse inattendue (HTTP {status}).",
			cannotReachServer: "Impossible de joindre le serveur (hors ligne, bloqué par CORS ou accès au réseau local refusé).",
			invalidUrl: "URL invalide.",
			httpsRequired: "L'URL du serveur doit commencer par https://",
			noQueryOrFragment: "N'ajoutez pas de paramètres (?query) ni de fragment (#fragment).",
			playerIdInvalid: "L'identifiant du joueur doit être un nombre.",
			tokenRequired: "Saisissez le jeton d'envoi (ou effacez l'URL du serveur).",
			discardConfirm: "Supprimer {count} envoi(s) en attente ? Téléchargez-les d'abord si vous souhaitez les conserver.",
			outboxWaiting: "En attente d'envoi : {count} mogi(s).",
			outboxRejected: "({count} refusé(s) par le serveur)",
			sentQueued: "{count} mogi(s) en attente envoyé(s)"
		},
		statsLive: {
			nextTrack: "Prochain circuit",
			tracks: "Circuits",
			startRaceOneTitle: "Votre position de départ pour la course 1",
			startRaceTitle: "Votre position de départ : votre place à la course précédente, sauf si le salon a été rouvert",
			auto: "auto",
			startPicksError: "Impossible de charger les suggestions de départ depuis le serveur de stats.",
			asPlayer: "avec {name}",
			changePlayer: "modifier",
			whichPlayer: "Quel joueur êtes-vous ?",
			choosePlayerForPicks: "Pour suggérer un circuit selon votre position de départ, ",
			mogiFinished: "Mogi terminé.",
			finishedPlaceRace: "vous avez fini {place} à la course {race}",
			whereFinishedRace: "votre place à la course {race}",
			raceStart: "Course {race} : vous partez",
			startPositionAria: "Votre position de départ à la course {race}",
			chooseStartRaceOne: "Choisissez votre position de départ à la course 1 pour voir les circuits conseillés.",
			placementMissing: "Votre place à la course {race} est introuvable. Choisissez votre position de départ pour voir les circuits conseillés.",
			loadingPicks: "Chargement des suggestions…",
			noMatchedRaces: "Aucune course avec un circuit étiqueté ne correspond encore sur le serveur.",
			trackPickTitle: "{name} : {edge} pts par rapport à votre score habituel ici · {average} pts · place moyenne {finish} · {count} courses{fewRaces}",
			fewRaces: "peu de courses",
			baselineDescription: "Depuis la place {place}, votre score habituel est de {points} pts. Scores supérieurs, pour les courses commencées à une place d'écart :",
			pick: "À choisir",
			allBetterPlayed: "Tous les circuits qui vous réussissent mieux ici ont déjà été joués dans ce mogi.",
			noBetterTrack: "Aucun circuit ne vous réussit mieux ici pour le moment.",
			avoid: "À éviter",
			recognitionLoading: "Chargement de la reconnaissance des circuits…",
			recognitionColorOnly: "Modèle d'image indisponible : reconnaissance par couleur uniquement (moins précise)",
			recognitionReady: "Reconnaissance des circuits à partir de {count} courses étiquetées",
			recognitionOff: "Reconnaissance des circuits désactivée : {error}",
			recognitionNoExamples: "le serveur ne contient pas encore d'exemples de circuits étiquetés",
			recognitionTokenRejected: "jeton d'envoi refusé",
			recognitionServerOld: "cette version du serveur de stats ne prend pas en charge la reconnaissance des circuits (mettez le serveur à jour)",
			emptyTracks: "Le circuit de chaque course est reconnu depuis son écran de résultats lors de la capture.",
			recognising: "Reconnaissance…",
			notRecognised: "Non reconnu",
			manual: "manuel",
			guessTitle: "Suggestion {number} : {track}",
			otherTrack: "Autre…",
			raceTrackAria: "Circuit de la course {race}",
			invalidTrackAbbr: "« {abbr} » n'est pas une abréviation de circuit connue (? = inconnu, DÉPART>ARRIVÉE ou ARRIVÉE<DÉPART = liaison).",
			raceResultsAlt: "Résultats de la course {race}",
			raceShort: "C",
			start: "départ"
		},
		statsRoom: {
			title: "Ce salon",
			loadError: "Impossible de charger l'aperçu du salon depuis le serveur de stats.",
			noMmr: "La liste du salon ne contient pas de MMR ; aucun calcul n'est possible.",
			loading: "Chargement…",
			summary: "{mmr} MMR{team} contre la moyenne du salon : {average} ({difference})",
			team: "(équipe)",
			choosePlayer: "Choisissez votre joueur (dans « Prochain circuit ») pour voir la valeur de chaque place.",
			placeListAria: "Variation de MMR pour chaque place d'arrivée",
			byMmr: "selon les MMR",
			now: "actuel",
			final: "final",
			placeTitle: "Place {place} : {difference} MMR{marks}",
			gainUntil: "Vous gagnez des MMR jusqu'à la place {place}.",
			everyPlaceLoses: "Toutes les places entraînent une perte de MMR.",
			seedPosition: "Si le salon terminait selon les MMR, vous seriez {place} ({difference}).",
			currentPosition: "Vous êtes actuellement {place} : {difference} si la course se terminait maintenant.",
			finalPosition: "Vous avez fini {place} : environ {difference}.",
			teammates: "Coéquipiers",
			teammate: "Coéquipier",
			teamHistory: "{count} mogi(s) ensemble : {net} MMR ({vsUsual} par mogi par rapport à votre moyenne)",
			firstTimeTeammates: "première équipe ensemble",
			asOpponents: "comme adversaires : {record}",
			opponentHistory: "{record} sur {count} mogi(s) · {mmr} MMR dans ces salons",
			usuallyAbove: "Habituellement devant vous",
			usuallyBelow: "Habituellement derrière vous",
			alsoMet: "Déjà rencontrés : {players}{more}.",
			andMore: " et {count} autres",
			noHistory: "Vous n'avez encore rencontré personne dans ce salon.",
			headToHeadExplanation: "Le face-à-face indique qui a marqué le plus de points lorsque vous étiez dans le même salon (vous–l'autre joueur)."
		},
		statsSelf: {
			remembered: "Nom mémorisé précédemment — appuyez sur Entrée pour confirmer.",
			notInRoster: "« {name} » ne figure pas dans cette liste. Choisissez votre joueur :",
			chooseHint: "Choisissez votre joueur dans la liste. Votre choix sera mémorisé.",
			confirm: "Confirmer",
			cancel: "Annuler",
			title: "Quel joueur êtes-vous ?",
			selectFirst: "Sélectionnez d'abord votre nom."
		},
		statsLabeler: {
			noScreenshot: "Aucune capture d'écran pour cette course",
			trackAbbreviation: "Abréviation du circuit",
			placeholder: "ex. BC — ou ? en cas de doute",
			back: "← Retour",
			unknown: "Inconnu (?)",
			connectingTitle: "Indiquer un circuit de liaison : DÉPART>ARRIVÉE ou ARRIVÉE<DÉPART, ex. MBC>CC ou CC<MBC",
			connecting: "↪ Liaison",
			next: "Suivant →",
			close: "Fermer",
			question: "Quel est ce circuit ?",
			keyboardHint: "Entrée = valider et continuer · Alt+1/2/3 = suggestion reconnue · Maj+Entrée = retour · ↑/↓ = choisir une suggestion · Tab = compléter · ? = inconnu · DÉPART>ARRIVÉE ou ARRIVÉE<DÉPART = liaison (ex. MBC>CC ou CC<MBC) · Échap = fermer",
			progressTitle: "Course {race}{track}",
			unknownRace: "Inconnu — cette course sera exclue des statistiques de circuits.",
			invalidTrack: "« {abbr} » n'est pas une abréviation de circuit connue. {suggestion}Saisissez ? pour le marquer comme inconnu.",
			didYouMean: "Vouliez-vous dire l'un de ceux-ci ?",
			connectingPrompt: "Circuit de liaison — saisissez maintenant sa destination.",
			connectingDescription: "Circuit de liaison : {from} → {to}",
			unknownTrack: "circuit inconnu",
			noMatch: "Aucun circuit correspondant.",
			raceProgress: "Course {current} sur {total}",
			playerRaceResult: "Vous : {result} · +{points} pts",
			resultsAlt: "Écran des résultats de la course {race}",
			recognised: "Reconnu :",
			guesses: "Suggestions :",
			finish: "Terminer ✓",
			typeTrackOrUnknown: "Saisissez l'abréviation du circuit, ou ? si vous ne la connaissez pas."
		},
		statsSession: {
			button: "📊 Statistiques",
			buttonTitle: "Étiqueter les circuits et envoyer les stats",
			mogiFinishedToast: "Mogi terminé — cliquez sur 📊 Statistiques lorsque vous êtes prêt à étiqueter les circuits et à envoyer les stats.",
			localSaveFailed: "Impossible d'enregistrer les stats du mogi sur cet appareil. Gardez cette page ouverte et réessayez.",
			labelTracks: "🏷️ Étiqueter les circuits",
			downloadJson: "💾 Télécharger le JSON de la session",
			resend: "📤 Renvoyer",
			send: "📤 Envoyer au serveur de stats",
			close: "Fermer",
			change: "modifier",
			title: "📊 Export des stats du mogi",
			serverDescription: "Session {id} · le renvoi met à jour le même mogi sur le serveur. Les captures d'écran ne sont jamais envoyées.",
			noServerDescription: "Aucun serveur de stats configuré — téléchargez le JSON pour l'importer sur votre site de stats, ou configurez un serveur dans les paramètres 📊.",
			you: "Vous",
			notChosen: "(non choisi)",
			track: "Circuit",
			points: "Pts",
			edit: "modifier",
			recognisedAutomatically: "Reconnu automatiquement",
			auto: "auto",
			sentEarlier: "Déjà envoyé.",
			notSentYet: "Pas encore envoyé.",
			openSettings: "Ouvrir les paramètres",
			retrySaved: "Enregistré dans la file d'attente et renvoyé automatiquement plus tard. Vous pouvez aussi télécharger le fichier.",
			rejected: "Refusé par le serveur : {message}. Corrigez les données (par ex. les circuits) puis renvoyez.",
			sending: "Envoi en cours…",
			waitingForTable: "Envoyé ✓ — en attente du tableau Lounge",
			linkedProvisional: "Lié au tableau #{table} (provisoire)",
			linkedConfirmed: "Lié au tableau #{table}",
			serverStatus: "État du serveur : {status}",
			tokenRejected: "Jeton d'envoi refusé — vérifiez les paramètres du serveur de stats.",
			rateLimited: "Trop de requêtes — le serveur de stats limite les envois.",
			serverError: "Erreur du serveur de stats (HTTP {status}).",
			cannotReachServer: "Impossible de joindre le serveur de stats.",
			exportTooLarge: "L'export est trop volumineux pour le serveur."
		},
		landingPage: {
			lead: "Capture, OCR, score ; directement dans votre navigateur. Aucun logiciel à installer, aucun envoi.",
			features: [
				"OCR hors ligne",
				"Gestion des déconnexions",
				"Résolution manuelle + édition",
				"Export Lounge"
			],
			steps: [
				"**1.** Cliquez sur __Commencer__ et collez la liste des 12 ou 24 joueurs (`1. Nom (12345 MMR)`).",
				"**2.** Choisissez votre webcam virtuelle dans l'aperçu.",
				"**3.** Après chaque course, appuyez sur __Capturer & OCR__. Appariage automatique ; en cas de doute, on vous demandera.",
				"**4.** Corrigez via __Modifier__ → __Enregistrer__. Exportez les scores quand c'est fini."
			],
			getStartedButton: "🚀 Commencer",
			notesLabel: "Notes",
			notes: [
				"La course 1 doit inclure tous les joueurs.",
				"Pour les mogis à 12 joueurs: Les courses à 10 joueurs sont valides ; 9 ou moins ⇒ à refaire.",
				"Prend en charge les formats FFA, 2v2, 3v3, 4v4, 6v6, 8v8 et 12v12 de la file Lounge.",
				"Tout reste local dans votre navigateur.",
				"Auto-capture : détecte la capture d'écran sur la Switch et l'enregistre automatiquement."
			],
			aboutLabel: "À propos",
			about: [
				"Créé par [Niet](https://github.com/PFQNiet) ; contributeurs : [TechyAlex](https://github.com/techyalex), [Mio Xenoblade](https://github.com/mio-xenoblade), [Contributeur Anonyme](https://github.com/cdhyppolite)",
				"[Voir le code source sur GitHub](https://github.com/PFQNiet/mkw-lounge-tracker)",
				"[Signaler un bug](https://github.com/PFQNiet/mkw-lounge-tracker/issues)"
			]
		},

		rosterSetup: {
			title: "Configuration de la liste",
			instructions: "Collez {count} joueurs :",
			wrongLength: "{count} joueurs attendus, {actual} trouvés.",
			badLine: "Ligne invalide : « {line} »",
			rosterLoaded: "Liste chargée !",
			raceCountTitle: "Choisir le nombre de courses",
			raceCountInstructions: "Choisissez le nombre de courses pour cette liste MKC :",
			raceCountCustom: "Saisir manuellement"
		},

		capture: {
			camera: "Caméra",
			noCameras: "(Aucune caméra trouvée)",
			selectCamera: "— Sélectionner une caméra —",
			cameraFallbackLabel: "Caméra {deviceId}",
			cameraStopped: "Caméra arrêtée",
			cameraStarted: "Caméra démarrée : {label}",
			cameraFailedToStart: "Impossible de démarrer la caméra sélectionnée",
			captureButton: "📸 Capturer & OCR",
			localSaveReminder: "⚠️ Pensez aussi à faire une capture d'écran sur la Switch !",
			autoCaptureLabel: "Auto-capture",
			teamModeAuto: "Équipes Auto",
			teamModeDisabled: "Équipes désactivées",
			useOverlay: "Connecter l'overlay",
			lastCapture: "Dernière capture",
			ocrResult: "OCR : « {ocrText} »",
			unresolved: "(non résolu)",
			maxRacesReached: "Nombre maximal de courses atteint.",
			captureCancelled: "Capture annulée",
			noScoreboardDetected: "Aucun tableau de scores détecté — capturez l'écran des résultats.",
			noPauseScreenDetected: "Échec du remplissage automatique — ouvrez l'écran Pause avec au moins 10 joueurs présents.",
			ocrFailed: "Échec de l'OCR. Voir la console pour plus de détails.",
			raceSaved: "Course {number} enregistrée !",
			capturedHalf: "Les 12 premiers joueurs ont été sélectionnés ; veuillez sélectionner la deuxième moitié."			
		},

		overlay: {
			connected: "Overlay connecté",
			failed: "Échec de la connexion à l'overlay",
			title: "Connexion de l'overlay",
			about: "L'overlay nécessite un programme relais en cours d'exécution sur votre ordinateur.",
			firstTime: "Si c'est votre première utilisation, [suivez ces instructions](https://github.com/PFQNiet/mkw-lounge-tracker/blob/master/obs-companion/README.md) pour commencer.",
			instructions: "Si c'est déjà fait, assurez-vous que le relais est en cours d'exécution. Si vous avez refusé l'autorisation du navigateur, vous devrez peut-être la réactiver dans les paramètres du site.",
			close: "Fermer"
		},

		manualResolution: {
			title: "Résoudre les joueurs non appariés",
			selectPlayer: "— Sélectionner un joueur —",
			capturedScreen: "Écran capturé pour l'assignation des joueurs"
		},

		editRace: {
			title: "Modifier la course",
			instructions: "Sélectionnez deux joueurs à permuter.",
			deleteRaceButton: "Supprimer la course",
			confirmDelete: "Supprimer définitivement cette course ?",
			disconnectedPlace: "DC",
			uniquePlacementError: "Chaque place 1..12 ne peut être choisie qu'une seule fois.",
			raceUpdated: "Course {number} mise à jour !",
			raceDeleted: "Course {number} supprimée !"
		},

		editRoster: {
			title: "Modifier la liste",
			team: "Équipe {id}",
			tag: "Tag",
			loungeName: "Nom Lounge",
			ingameName: "Nom en jeu",
			substitute: "Remplaçant",
			autodetect: "(détection auto)",
			noSubstitute: "(aucun)",
			editSubButton: "Modifier",
			autofill: "Remplir auto.",
			rosterUpdated: "Liste mise à jour !"
		},

		substitutePlayer: {
			title: "Remplacer un joueur",
			joinedAt: "A rejoint à la course n°",
			newSubstitute: "Nouveau remplaçant",
			substituteUpdated: "Remplaçant mis à jour !"
		},

		scoreboard: {
			title: "Classement",
			team: "Équipe",
			player: "Joueur",
			raceNumber: "C{number}",
			total: "Total",
			editRosterButton: "Modifier la liste",
			newSessionButton: "🧹 Nouvelle session",
			snapshotScoresButton: "🖼️ Capture",
			downloadZipButton: "📦 Télécharger le ZIP",
			exportScoresButton: "📤 Exporter les scores"
		},

		exportScores: {
			title: "Exporter les scores",
			format: "Format",
			close: "Fermer",
			copy: "Copier",
			copiedToClipboard: "Copié !",
			failedToCopy: "Échec de la copie, utilisez Ctrl/Cmd+C pour copier manuellement."
		},

		gallery: {
			title: "Historique des courses",
			imageAltText: "Capture de la course {number}",
			imageCaption: "Course {number} · {time}"
		}
	},

	format: {
		/** @param {number} n */
		ordinal(n) {
			// FR ordinals: 1er, then 2e, 3e, …; we'll add a FIGURE SPACE for mono alignment on other places.
			return `e${n === 1 ? 'r' : '\u2007'}`;
		},
		/** @param {number} n */
		place(n) {
			// Prepend a FIGURE SPACE for single-digit numbers so they align with 10+ in mono/tabular fonts.
			return `${n < 10 ? '\u2007' : ''}${n}${this.ordinal(n)}`;
		},

		/** @param {number} n */
		number(n) { return n.toLocaleString('fr'); },
		/** @param {Date} d */
		time(d) { return d.toLocaleTimeString('fr', { timeStyle: 'short' }); }
	}
};
