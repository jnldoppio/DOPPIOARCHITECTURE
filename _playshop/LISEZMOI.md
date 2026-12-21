# Playshop sur le site — mode d'emploi

Les présentations Playshop sont publiées **chiffrées** sur doppioarchitecture.com.
Chaque client reçoit un code. Ce code permet de retrouver sa présentation et de la déchiffrer dans son navigateur.
Sans le code, les fichiers publiés (y compris sur GitHub, où le dépôt est public) sont illisibles.

## Côté client

1. Sur doppioarchitecture.com, cliquer n'importe où, puis sur **PLAYSHOP** en bas à gauche.
2. Saisir son code. Les majuscules, les espaces, les tirets et les accents ne comptent pas.
3. La présentation s'ouvre sur `/playshop/`.

Lien direct, sans saisie : `https://doppioarchitecture.com/playshop/#code=LE-CODE`

## Publier ou mettre à jour une présentation

Il faut Node.js (version 18 ou plus) : https://nodejs.org, version « LTS ».

Dans PowerShell, depuis le dossier SITE DOPPIO :

```
node _playshop/chiffrer.js "..\Doppio Playshop\presentations\bondues" "le-code-du-client"
```

Envoyer ensuite le site comme d'habitude (`envoyer.bat`).

- **Choisir un code long** : 3 ou 4 mots et un nombre, par exemple `terrasse-tilleul-71-noyer`. Un code court peut être deviné.
- **Le code n'est écrit nulle part dans le site.** Notez-le de votre côté, hors du dossier SITE DOPPIO.
- Pour **mettre à jour** une présentation : relancer la même commande avec le même code.
- Pour **changer de code** (retirer l'accès à quelqu'un) : relancer la commande avec un nouveau code, puis supprimer l'ancien dossier `playshop/p/<identifiant>/`. Le script affiche l'identifiant.

## Fichiers

```
_playshop/chiffrer.js        le script de chiffrement (exclu du site publié)
playshop/index.html          le lecteur : demande le code et déchiffre
playshop/moteur/             le moteur Playshop (copie de Doppio Playshop/_moteur)
playshop/p/<identifiant>/    une présentation chiffrée (data.bin + images .bin)
_includes/maintenance.html   la page d'accueil avec PLAYSHOP en bas à gauche
_includes/playshop-word.svg  le mot PLAYSHOP, dessiné comme le logo
```

Quand le moteur change dans « Doppio Playshop/_moteur », recopier `playshop.css` et `playshop.js` dans `playshop/moteur/`.
