# LED TV

Français · [English](README.en.md) · [Español](README.es.md) · [Deutsch](README.de.md)

[![Tests](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml/badge.svg)](https://github.com/Majinzizou/LED-TV/actions/workflows/ci.yml)

Une appli web simple, en français, anglais, espagnol et allemand, pour le boîtier **HDMI Sync Box Action / LSC (3225765, puce BK7238)**.
Les LED derrière la TV suivent les couleurs du bord de l'image. L'appli est dans le boîtier : pas de compte, pas de cloud.

![L'appli : contrôle, placement et réglages](docs/appli.png)

## Fonctions

- **Suivi de l'écran**, couleur fixe, 15 effets, ambiances et minuterie
- **HDR** : conversion des couleurs, contraste réglable, mode Auto, HDR ou SDR. Le mode Auto devine d'après l'image et peut se tromper
- **Taille au centimètre**, câble à gauche ou à droite, guide de pose et repères de couleur
- **Coupures HDMI** : les LED gardent la dernière image au lieu de clignoter
- **Veille** quand la console s'éteint, puis reprise toute seule
- **Diagnostic** : Wi-Fi, signal, coupures, alerte si l'image ne va pas avec le mode HDR choisi
- **4 langues** : celle du téléphone est choisie toute seule, et se change dans Réglages
- **Réglages automatiques** : les meilleurs réglages reviennent à chaque passage en suivi, ou « Les miens » pour garder les tiens
- **10 ambiances prêtes** : Jeu, Film, Sport, Nuit, Lecture, Détente, Cheminée, Océan, Étoiles et Fête, plus 12 à toi
- **Peindre bloc par bloc** : une couleur par bloc, au doigt sur le dessin de la TV, à garder comme ambiance
- **Dessins animés** : ils tournent, respirent ou scintillent, à la vitesse que tu veux ; dégradé automatique et 8 dessins prêts
- **Avis de nouvelle version** : l’appli lit une fois par jour un petit fichier sur GitHub (désactivable), rien ne s’installe tout seul
- **Barre de chargement sur les LED** pendant une mise à jour : bleu, vert à la fin, rouge en cas d’échec
- **Profils Jeu et Film** : le profil choisi revient à chaque passage en suivi
- **Régler les couleurs** : blanc, gris, rouge, vert et bleu, en comparant le mur avec le téléphone
- **Puissance automatique** et **anti-scintillement**, sans retarder les grands changements
- **Programmation** : allumer et éteindre à heure fixe
- **Puissance du suivi** : renforce les LED de 50 à 300 %, sans changer les teintes
- **Nuit** : lumière plus douce entre deux heures choisies
- **Ambiances partagées** entre tous tes appareils
- **Réseau de la maison seulement** : le boîtier refuse les visiteurs venus d'Internet ou d'un autre réseau
- **Annuler**, sauvegarde et restauration des réglages, commandes pour Siri (Raccourcis)

## Essayer sans boîtier

Il faut seulement Python 3 :

```sh
python3 app/simulateur.py 8088
```

Ouvre ensuite <http://127.0.0.1:8088>.

## Installer

> [!WARNING]
> Remplacer le programme d'origine se fait à tes risques. L'appli LSC ne marchera plus et il n'y a pas de retour simple.

1. Copie `secrets.example.yaml` sous le nom `secrets.yaml` et remplis-le.
2. Compile avec [ESPHome](https://esphome.io) : `esphome compile hdmi_syncbox.yaml`
3. Pour la première installation, suis les instructions du [projet d'origine](https://github.com/vevsvevs/action-hdmi-syncbox).
4. Ensuite, `outils/mise-a-jour.sh` compile et envoie les nouvelles versions par le Wi-Fi (Linux avec Podman).

L'appli est alors sur <http://hdmi-syncbox.local>. Sur iPhone : Partager > Sur l'écran d'accueil.

**Sécurité :** la page n'a pas de mot de passe. Elle ne répond qu'aux appareils du même réseau (Wi-Fi ou câble), donc toute personne connectée à ce réseau peut commander les LED.

La nuit utilise l'heure de Paris : change `timezone` au début de `hdmi_syncbox.yaml` si tu habites ailleurs.

## Tests

```sh
tests/lancer.sh
```

Tailles, ordre des blocs, minuterie, veille, coupures, puissance et sauvegardes sont vérifiés sur PC (g++ et Node.js).

## Écran noir sur PS5 au lancement d'un jeu

**Le problème :** l'écran devient noir quelques secondes, souvent deux fois, quand tu lances un jeu ou une appli. Jamais en pleine partie, et jamais avec la PS5 branchée directement à la TV.

**Ce qui l'a réglé ici :** forcer la PS5 en HDCP 1.4.

1. Éteins complètement la PS5 (pas en mode repos).
2. Garde le bouton d'alimentation appuyé jusqu'au **deuxième bip** (environ 7 secondes) : c'est le mode sans échec.
3. Branche la manette avec son câble USB et appuie sur la touche PS.
4. Choisis **Changer la sortie vidéo**, puis **Changer le mode HDCP**, puis **HDCP 1.4 uniquement**.
5. Redémarre la PS5.

> [!CAUTION]
> Dans ce menu, ne choisis pas les options de réinitialisation ou de réinstallation : elles peuvent effacer tes données.

- **Netflix marche** sur la PS5 en HDCP 1.4 (testé ici). Les autres applis de streaming ne sont pas testées : [une personne](<https://www.resetera.com/threads/do-you-enable-hdcp-on-your-ps5.1353832/>) signale un refus. La 4K y est normalement impossible. En cas de refus, utilise l'appli de la TV, ou reviens en arrière.
- **Revenir en arrière :** même menu, choisis **Automatique**.
- **Cause probable, non prouvée :** le boîtier accepte HDCP 2.2, mais pas cette TV. La protection est alors renégociée à chaque lancement.
- **Si ça ne suffit pas :** essaie des câbles HDMI courts des deux côtés du boîtier.

Testé avec une seule PS5 et une TV HDMI 1.4, en 1080p HDR.

## Limites

- Le boîtier fournit 10 images de 16 × 16 points par seconde : un léger retard est normal.
- Il ne dit pas si l'image est en HDR.
- L'appli ne commande pas le passage de l'image vers la TV. Elle ne peut pas empêcher un écran noir : voir la solution pour PS5 plus haut.
- Testé sur un seul boîtier, avec une TV 32 pouces.

## Crédits

Basé sur [vevsvevs/action-hdmi-syncbox](https://github.com/vevsvevs/action-hdmi-syncbox), lui-même issu du travail de [matiserv](https://github.com/matiserv/action-hdmi-sync-box). Licence MIT, voir [LICENSE](LICENSE).
Projet indépendant, sans lien avec Action, LSC ou Sony.
