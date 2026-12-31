export default {
	_meta: {
		name: 'Deutsch',
		dir: 'ltr',
		code: 'de'
	},

	text: {
		title: "MKW Mogi Manager",
		loading: "Wird geladen…",
		processing: "Wird verarbeitet…",
		save: "Speichern",
		confirm: "Bestätigen",
		cancel: "Abbrechen",
		blank: "—",
		settings: {
			title: "Einstellungen",
			gameModeDescription: "Spielmodus auswählen.",
			forceManualResolveIfSimilar: "Ähnliche Namen manuell zuordnen lassen",
			forceManualResolveIfSimilarDescription: "Bei Namen, die zu mehreren Spielern passen könnten, manuell nachfragen.",
			teamOcrDescription: "Deaktiviere diese Option, wenn du in einem Format spielst, in dem Teams aktiviert werden können, aber nicht aktiviert sind."
		},
		statsSettings: {
			button: "📊 Stats-Server",
			buttonDescription: "Den optionalen Stats-Server und die Datenübertragung konfigurieren.",
			title: "📊 Stats-Server",
			description: "Optional. Jedes beendete Mogi (Spielerliste, Ergebnisse und Strecken — keine Screenshots) an deinen eigenen MKW-Advanced-Stats-Server senden. Diese Einstellungen werden nur in diesem Browser gespeichert. Lass die URL leer, um das Senden zu deaktivieren.",
			serverUrl: "Server-URL",
			uploadToken: "Upload-Token",
			playerId: "Deine Lounge-Spieler-ID",
			optional: "optional",
			show: "Anzeigen",
			hide: "Ausblenden",
			showToken: "Token anzeigen",
			hideToken: "Token ausblenden",
			labelTracks: "Strecken nach jedem Mogi zuordnen",
			labelingDefault: "(standardmäßig aktiviert, wenn ein Stats-Server eingerichtet ist)",
			liveRecognition: "Die Strecke jedes Rennens erkennen und die nächste Strecke vorschlagen",
			liveRecognitionHint: "(benötigt den Server; lädt einmalig ein ca. 14 MB großes Bildmodell)",
			testConnection: "Verbindung testen",
			testing: "Verbindung wird getestet…",
			enterUrlFirst: "Gib zuerst eine Server-URL ein.",
			tracksLoaded: "{count} Strecken geladen",
			tracksUnavailable: "/api/tracks konnte nicht geladen werden",
			retryNow: "Jetzt senden / erneut versuchen",
			downloadAll: "Alle herunterladen",
			discard: "Verwerfen",
			save: "Speichern",
			cancel: "Abbrechen",
			saved: "Stats-Einstellungen gespeichert",
			connected: "Mit {server} verbunden ✓",
			tokenRejected: "Server erreicht, aber das Upload-Token wurde abgelehnt.",
			schemaUnsupported: "Der Server akzeptiert schemaVersion 1 nicht (unterstützt: {versions}).",
			unexpectedResponse: "Unerwartete Antwort (HTTP {status}).",
			cannotReachServer: "Server nicht erreichbar (offline, durch CORS blockiert oder Zugriff auf das lokale Netzwerk verweigert).",
			invalidUrl: "Ungültige URL.",
			httpsRequired: "Die Server-URL muss mit https:// beginnen.",
			noQueryOrFragment: "Keine ?query oder #fragment angeben.",
			playerIdInvalid: "Die Spieler-ID muss eine Zahl sein.",
			tokenRequired: "Gib das Upload-Token ein (oder lösche die Server-URL).",
			discardConfirm: "{count} ausstehende Upload(s) verwerfen? Lade sie zuerst herunter, wenn du sie noch benötigst.",
			outboxWaiting: "Ausgang: {count} Mogi(s) warten auf den Versand.",
			outboxRejected: "({count} vom Server abgelehnt)",
			sentQueued: "{count} ausstehende(s) Mogi gesendet"
		},
		statsLive: {
			nextTrack: "Nächste Strecke",
			tracks: "Strecken",
			startRaceOneTitle: "Deine Startposition in Rennen 1",
			startRaceTitle: "Deine Startposition: dein Platz im vorherigen Rennen, außer wenn der Raum neu geöffnet wurde",
			auto: "automatisch",
			startPicksError: "Startpositionsvorschläge konnten nicht vom Stats-Server geladen werden.",
			asPlayer: "als {name}",
			changePlayer: "ändern",
			whichPlayer: "Welcher Spieler bist du?",
			choosePlayerForPicks: "Um eine Strecke für deine Startposition vorzuschlagen, ",
			mogiFinished: "Mogi beendet.",
			finishedPlaceRace: "du hast in Rennen {race} Platz {place} erreicht",
			whereFinishedRace: "dein Platz in Rennen {race}",
			raceStart: "Rennen {race}: dein Startplatz",
			startPositionAria: "Deine Startposition in Rennen {race}",
			chooseStartRaceOne: "Wähle deinen Startplatz in Rennen 1, um Streckenvorschläge zu sehen.",
			placementMissing: "Dein Platz in Rennen {race} wurde nicht gefunden. Wähle deinen Startplatz, um Streckenvorschläge zu sehen.",
			loadingPicks: "Vorschläge werden geladen…",
			noMatchedRaces: "Auf dem Server gibt es noch keine passenden Rennen mit Streckenlabels.",
			trackPickTitle: "{name}: {edge} Punkte im Vergleich zu deinem üblichen Ergebnis hier · {average} Punkte · Platz {finish} · {count} Rennen{fewRaces}",
			fewRaces: "wenige Rennen",
			baselineDescription: "Von Platz {place} erzielst du normalerweise {points} Punkte. Mehr Punkte, bei Rennen mit höchstens einem Platz Unterschied beim Start:",
			pick: "Wählen",
			allBetterPlayed: "Alle Strecken, auf denen du hier üblicherweise besser abschneidest, wurden in diesem Mogi bereits gespielt.",
			noBetterTrack: "Bisher gibt es keine Strecke, auf der du hier üblicherweise besser abschneidest.",
			avoid: "Meiden",
			recognitionLoading: "Streckenerkennung wird geladen…",
			recognitionColorOnly: "Bildmodell nicht verfügbar: Erkennung nur anhand der Farben (weniger genau)",
			recognitionReady: "Streckenerkennung anhand von {count} gelabelten Rennen",
			recognitionOff: "Streckenerkennung deaktiviert: {error}",
			recognitionNoExamples: "der Server hat noch keine gelabelten Streckenbeispiele",
			recognitionTokenRejected: "Upload-Token abgelehnt",
			recognitionServerOld: "diese Stats-Server-Version unterstützt keine Streckenerkennung (Server aktualisieren)",
			emptyTracks: "Die Strecke jedes Rennens wird beim Erfassen anhand des Ergebnisbildschirms erkannt.",
			recognising: "Wird erkannt…",
			notRecognised: "Nicht erkannt",
			manual: "manuell",
			guessTitle: "Vorschlag {number}: {track}",
			otherTrack: "Andere…",
			raceTrackAria: "Strecke von Rennen {race}",
			invalidTrackAbbr: "„{abbr}“ ist keine bekannte Streckenabkürzung (? = unbekannt, VON>NACH oder NACH<VON = Verbindung).",
			raceResultsAlt: "Ergebnisse von Rennen {race}",
			raceShort: "R",
			start: "Start"
		},
		statsRoom: {
			title: "Dieser Raum",
			loadError: "Raumvorschau konnte nicht vom Stats-Server geladen werden.",
			noMmr: "Die Raumliste enthält keine MMR-Werte; es gibt nichts zu berechnen.",
			loading: "Wird geladen…",
			summary: "{mmr} MMR{team} gegenüber dem Raumdurchschnitt {average} ({difference})",
			team: "(Team)",
			choosePlayer: "Wähle unter „Nächste Strecke“ deinen Spieler aus, um den Wert jedes Platzes zu sehen.",
			placeListAria: "MMR-Änderung für jeden Endplatz",
			byMmr: "nach MMR",
			now: "aktuell",
			final: "Endstand",
			placeTitle: "Platz {place}: {difference} MMR{marks}",
			gainUntil: "Bis Platz {place} erhältst du MMR.",
			everyPlaceLoses: "Bei jedem Platz verlierst du MMR.",
			seedPosition: "Wenn der Raum nach MMR enden würde, wärst du auf Platz {place} ({difference}).",
			currentPosition: "Aktuell bist du auf Platz {place}: {difference}, falls es jetzt enden würde.",
			finalPosition: "Du hast Platz {place} erreicht: etwa {difference}.",
			teammates: "Teammitglieder",
			teammate: "Teammitglied",
			teamHistory: "{count} gemeinsames/gemeinsame Mogi(s): {net} MMR ({vsUsual} pro Mogi im Vergleich zu deinem üblichen Wert)",
			firstTimeTeammates: "zum ersten Mal gemeinsam im Team",
			asOpponents: "als Gegner: {record}",
			opponentHistory: "{record} in {count} Mogi(s) · {mmr} MMR in diesen Räumen",
			usuallyAbove: "Meistens vor dir",
			usuallyBelow: "Meistens hinter dir",
			alsoMet: "Schon begegnet: {players}{more}.",
			andMore: " und {count} weitere",
			noHistory: "Du bist bisher niemandem in diesem Raum begegnet.",
			headToHeadExplanation: "Der direkte Vergleich zeigt, wer mehr Punkte erzielt hat, wenn ihr im selben Raum wart (du–andere Person)."
		},
		statsSelf: {
			remembered: "Aus der letzten Sitzung übernommen — drücke Enter zum Bestätigen.",
			notInRoster: "„{name}“ steht nicht in dieser Spielerliste. Wähle dich selbst aus:",
			chooseHint: "Wähle dich selbst aus der Spielerliste. Die Auswahl wird gespeichert.",
			confirm: "Bestätigen",
			cancel: "Abbrechen",
			title: "Welcher Spieler bist du?",
			selectFirst: "Wähle zuerst deinen Namen aus."
		},
		statsLabeler: {
			noScreenshot: "Kein Screenshot für dieses Rennen",
			trackAbbreviation: "Streckenabkürzung",
			placeholder: "z. B. BC — oder ? bei Unsicherheit",
			back: "← Zurück",
			unknown: "Unbekannt (?)",
			connectingTitle: "Als Verbindungsstrecke markieren: VON>NACH oder NACH<VON, z. B. MBC>CC oder CC<MBC",
			connecting: "↪ Verbindung",
			next: "Weiter →",
			close: "Schließen",
			question: "Welche Strecke ist das?",
			keyboardHint: "Enter = bestätigen und weiter · Alt+1/2/3 = erkannter Vorschlag · Umschalt+Enter = zurück · ↑/↓ = Vorschlag auswählen · Tab = vervollständigen · ? = unbekannt · VON>NACH oder NACH<VON = Verbindungsstrecke (z. B. MBC>CC oder CC<MBC) · Esc = schließen",
			progressTitle: "Rennen {race}{track}",
			unknownRace: "Unbekannt — dieses Rennen wird aus der Streckenstatistik ausgeschlossen.",
			invalidTrack: "„{abbr}“ ist keine bekannte Streckenabkürzung. {suggestion}Gib ? ein, um die Strecke als unbekannt zu markieren.",
			didYouMean: "Meintest du eine dieser Strecken?",
			connectingPrompt: "Verbindungsstrecke — gib jetzt das Ziel ein.",
			connectingDescription: "Verbindungsstrecke: {from} → {to}",
			unknownTrack: "unbekannte Strecke",
			noMatch: "Keine passende Strecke gefunden.",
			raceProgress: "Rennen {current} von {total}",
			playerRaceResult: "Du: {result} · +{points} Punkte",
			resultsAlt: "Ergebnisbildschirm von Rennen {race}",
			recognised: "Erkannt:",
			guesses: "Vorschläge:",
			finish: "Abschließen ✓",
			typeTrackOrUnknown: "Gib die Streckenabkürzung ein oder ? falls du sie nicht kennst."
		},
		statsSession: {
			button: "📊 Statistiken",
			buttonTitle: "Strecken zuordnen und Stats senden",
			mogiFinishedToast: "Mogi beendet — klicke auf 📊 Statistiken, wenn du die Strecken zuordnen und Stats senden möchtest.",
			localSaveFailed: "Die Mogi-Statistiken konnten nicht auf diesem Gerät gespeichert werden. Lass diese Seite geöffnet und versuche es erneut.",
			labelTracks: "🏷️ Strecken zuordnen",
			downloadJson: "💾 Sitzungs-JSON herunterladen",
			resend: "📤 Erneut senden",
			send: "📤 An Stats-Server senden",
			close: "Schließen",
			change: "ändern",
			title: "📊 Mogi-Stats exportieren",
			serverDescription: "Sitzung {id} · erneutes Senden aktualisiert dasselbe Mogi auf dem Server. Screenshots werden nie hochgeladen.",
			noServerDescription: "Kein Stats-Server eingerichtet — lade die JSON-Datei herunter und importiere sie auf deiner Stats-Seite oder richte einen Server in den 📊 Einstellungen ein.",
			you: "Du",
			notChosen: "(nicht ausgewählt)",
			track: "Strecke",
			points: "Pkt.",
			edit: "bearbeiten",
			recognisedAutomatically: "Automatisch erkannt",
			auto: "auto",
			sentEarlier: "Bereits gesendet.",
			notSentYet: "Noch nicht gesendet.",
			openSettings: "Einstellungen öffnen",
			retrySaved: "In der Warteschlange gespeichert und wird automatisch erneut gesendet. Du kannst stattdessen auch die Datei herunterladen.",
			rejected: "Vom Server abgelehnt: {message}. Korrigiere die Angaben (z. B. Streckenlabels) und sende erneut.",
			sending: "Wird gesendet…",
			waitingForTable: "Gesendet ✓ — warte auf die Lounge-Tabelle",
			linkedProvisional: "Mit Tabelle #{table} verknüpft (vorläufig)",
			linkedConfirmed: "Mit Tabelle #{table} verknüpft",
			serverStatus: "Serverstatus: {status}",
			tokenRejected: "Upload-Token abgelehnt — überprüfe die Stats-Server-Einstellungen.",
			rateLimited: "Zu viele Anfragen — der Stats-Server begrenzt die Uploads.",
			serverError: "Stats-Serverfehler (HTTP {status}).",
			cannotReachServer: "Stats-Server nicht erreichbar.",
			exportTooLarge: "Der Export ist für den Server zu groß."
		},

		landingPage: {
			lead: "Capture, OCR, Punkte ; direkt im Browser. Keine Installation, kein Upload.",
			features: [
				"Offline-OCR",
				"DC-Handling",
				"Manuelle Zuordnung & Bearbeitung",
				"Lounge-Export"
			],
			steps: [
				"**1.** Klicke **Los geht's** und füge die 12- oder 24-Spieler-Liste ein (`1. Name (12345 MMR)`)",
				"**2.** Wähle deine virtuelle Webcam in der Vorschau.",
				"**3.** Nach jedem Rennen **Aufnehmen & OCR** drücken. Zuordnung passiert automatisch; bei Unsicherheit wirst du gefragt.",
				"**4.** Korrigiere über **Bearbeiten** → **Speichern**. Am Ende Punkte exportieren."
			],
			getStartedButton: "🚀 Los geht's",
			notesLabel: "Hinweise",
			notes: [
				"Rennen 1 muss alle Spieler enthalten.",
				"Für 12-Spieler-Mogis: 10-Spieler-Rennen sind gültig; 9 oder weniger ⇒ Neustart.",
				"Unterstützt FFA-, 2v2-, 3v3-, 4v4-, 6v6-, 8v8- und 12v12-Lounge-Queue-Formate.",
				"Alles bleibt lokal in deinem Browser.",
				"Auto-Capture: erkennt den Ergebnisscreen der Switch und speichert automatisch."
			],
			aboutLabel: "Über",
			about: [
				"Erstellt von [Niet](https://github.com/PFQNiet) ; Mitwirkende: [TechyAlex](https://github.com/techyalex), [Mio Xenoblade](https://github.com/mio-xenoblade), [Anonymer Mitwirkender](https://github.com/cdhyppolite)",
				"[Quellcode auf GitHub ansehen](https://github.com/PFQNiet/mkw-lounge-tracker)",
				"[Bug melden](https://github.com/PFQNiet/mkw-lounge-tracker/issues)"
			]
		},

		rosterSetup: {
			title: "Spielerliste einrichten",
			instructions: "Füge {count} Spieler ein:",
			wrongLength: "Erwartet: {count} Spieler, erhalten: {actual}.",
			badLine: "Ungültige Zeile: „{line}“",
			rosterLoaded: "Liste geladen!",
			raceCountTitle: "Anzahl der Rennen auswählen",
			raceCountInstructions: "Wähle die Anzahl der Rennen für diese MKC-Liste:",
			raceCountCustom: "Manuell eingeben"
		},

		capture: {
			camera: "Kamera",
			noCameras: "(Keine Kamera gefunden)",
			selectCamera: "— Kamera auswählen —",
			cameraFallbackLabel: "Kamera {deviceId}",
			cameraStopped: "Kamera gestoppt",
			cameraStarted: "Kamera gestartet: {label}",
			cameraFailedToStart: "Ausgewählte Kamera konnte nicht gestartet werden",
			captureButton: "📸 Aufnehmen & OCR",
			localSaveReminder: "⚠️ Mache zusätzlich einen Screenshot auf der Switch!",
			autoCaptureLabel: "Auto-Capture",
			teamModeAuto: "Teams automatisch",
			teamModeDisabled: "Teams deaktiviert",
			useOverlay: "Overlay verbinden",
			lastCapture: "Letzte Aufnahme",
			ocrResult: "OCR: „{ocrText}“",
			unresolved: "(nicht zugeordnet)",
			maxRacesReached: "Maximale Anzahl Rennen erreicht.",
			captureCancelled: "Aufnahme abgebrochen",
			noScoreboardDetected: "Kein Ergebnisscreen erkannt — bitte den Ergebnisscreen erfassen.",
			noPauseScreenDetected: "Automatisches Ausfüllen fehlgeschlagen — bitte den Pausebildschirm mit mindestens 10 anwesenden Spielern öffnen.",
			ocrFailed: "OCR fehlgeschlagen. Details in der Konsole.",
			raceSaved: "Rennen {number} gespeichert!",
			capturedHalf: "Die ersten 12 Spieler wurden erfasst, bitte erfassen Sie nun die zweite Hälfte."
		},

		overlay: {
			connected: "Overlay verbunden",
			failed: "Overlay-Verbindung fehlgeschlagen",
			title: "Overlay-Verbindung",
			about: "Das Overlay benötigt eine Bridge, die auf deinem Computer läuft.",
			firstTime: "Wenn du es zum ersten Mal benutzt, [folge diesen Anweisungen](https://github.com/PFQNiet/mkw-lounge-tracker/blob/master/obs-companion/README.md), um zu beginnen.",
			instructions: "Wenn du das bereits getan hast, stelle sicher, dass die Bridge läuft. Falls du dem Browser die Verbindung zu localhost verweigert hast, musst du diese Berechtigung möglicherweise in den Website-Einstellungen zurücksetzen.",
			close: "Schließen"
		},

		manualResolution: {
			title: "Nicht zugeordnete Spieler auflösen",
			selectPlayer: "— Spieler auswählen —",
			capturedScreen: "Aufgenommener Bildschirm zur Spielerzuordnung"
		},

		editRace: {
			title: "Rennen bearbeiten",
			instructions: "Wähle zwei Spieler zum Tauschen aus.",
			deleteRaceButton: "Rennen löschen",
			confirmDelete: "Dieses Rennen endgültig löschen?",
			disconnectedPlace: "DC",
			uniquePlacementError: "Jede Platzierung 1..12 darf nur einmal gewählt werden.",
			raceUpdated: "Rennen {number} aktualisiert!",
			raceDeleted: "Rennen {number} gelöscht!"
		},

		editRoster: {
			title: "Liste bearbeiten",
			team: "Team {id}",
			tag: "Tag",
			loungeName: "Lounge-Name",
			ingameName: "In-Game-Name",
			substitute: "Ersatzspieler",
			autodetect: "(automatisch erkannt)",
			noSubstitute: "(kein)",
			editSubButton: "Bearbeiten",
			autofill: "Auto-füllen",
			rosterUpdated: "Liste aktualisiert!"
		},

		substitutePlayer: {
			title: "Spieler ersetzen",
			joinedAt: "Eingestiegen ab Rennen Nr.",
			newSubstitute: "Neuer Ersatzspieler",
			substituteUpdated: "Ersatzspieler aktualisiert!"
		},

		scoreboard: {
			title: "Rangliste",
			team: "Team",
			player: "Spieler",
			raceNumber: "R{number}",
			total: "Gesamt",
			editRosterButton: "Liste bearbeiten",
			newSessionButton: "🧹 Neue Session",
			snapshotScoresButton: "🖼️ Schnappschuss",
			downloadZipButton: "📦 ZIP herunterladen",
			exportScoresButton: "📤 Punkte exportieren"
		},

		exportScores: {
			title: "Punkte exportieren",
			format: "Format",
			close: "Schließen",
			copy: "Kopieren",
			copiedToClipboard: "Kopiert!",
			failedToCopy: "Kopieren fehlgeschlagen — mit Strg/Cmd+C manuell kopieren."
		},

		gallery: {
			title: "Rennhistorie",
			imageAltText: "Screenshot Rennen {number}",
			imageCaption: "Rennen {number} · {time}"
		}
	},

	format: {
		ordinal() {
			// Deutsche Ordinale: „1.“ „2.“ „3.“ …
			return '.';
		},
		/** @param {number} n */
		place(n) {
			// Pad single digits with FIGURE SPACE so „2.“ aligns with „10.“ in Mono/Tabular
			return `${n < 10 ? '\u2007' : ''}${n}.`;
		},
		/** @param {number} n */
		number(n) { return n.toLocaleString('de'); },
		/** @param {Date} d */
		time(d) { return d.toLocaleTimeString('de', { timeStyle: 'short' }); }
	}
};
