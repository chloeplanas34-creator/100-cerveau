# 100 % Cerveau

Jeu web de réflexion pure inspiré de l'ambiance des jeux télévisés de logique : aucune culture générale, uniquement de l'observation, de la déduction et du raisonnement.

- **10 catégories** : suites logiques, intrus, images à observer, figures à compléter, suites de symboles, énigmes de déduction, logique mathématique, rotations & symétries, problèmes spatiaux, règles cachées.
- **4 modes** : classique (10 épreuves progressives), chronométré (90 s), entraînement (par catégorie), défi quotidien (8 énigmes identiques pour tous, graine = date).
- **4 niveaux** (Découverte, Normal, Expert, Génie), à débloquer ; statistiques, records, 15 défis à débloquer (stockés dans `localStorage`).
- **Banque de questions générée et vérifiée** : chaque générateur (`js/q1.js`, `js/q2.js`) contrôle par force brute ou par règles que la réponse est unique (énigmes de déduction résolues exhaustivement, règles cachées testées contre une batterie de règles concurrentes, etc.).

## Tests
Pas de Node requis : `tools/runtest.sh [n]` exécute `tools/test.html` dans Edge headless (génère n questions par catégorie et difficulté et vérifie la structure). `tools/auto.sh "auto=0.8&mode=classic&level=normal"` joue une partie complète automatiquement.

https://chloeplanas34-creator.github.io/100-cerveau/
