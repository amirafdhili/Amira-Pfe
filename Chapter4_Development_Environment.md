4.2 Environnement de développement

Dans cette section, nous présentons l'environnement technique et matériel utilisé pour le développement de la plateforme EducENTRE.

4.2.1 Environnement technique

Frontend
React JS
React est une bibliothèque JavaScript pour les interfaces utilisateur (UI). Elle facilite la création d'interfaces interactives en définissant des vues simples pour chaque état de l'application. Les composants autonomes de React maintiennent leur propre état et se combinent pour créer des interfaces utilisateur complexes. React met à jour de manière optimisée uniquement les composants nécessaires lorsque les données changent. La version utilisée dans ce projet est React 18.3.1.

TypeScript
TypeScript est un langage de programmation libre et open source développé par Microsoft. Il s'agit d'un sur-ensemble de JavaScript qui ajoute un typage statique et des fonctionnalités orientées objet. TypeScript est utilisé dans ce projet pour garantir une meilleure maintenance du code et éviter les erreurs de typage à compile-time.

Tailwind CSS
Tailwind CSS est un framework CSS open source qui se distingue des autres frameworks tels que Bootstrap. Au lieu de fournir des classes prédéfinies pour des éléments spécifiques tels que des boutons ou des tables, Tailwind propose une liste de classes CSS utilitaires. Ces classes peuvent être combinées et agencées pour ajouter du style à chaque élément de manière flexible. La version utilisée est Tailwind CSS 3.4.17.

Vite
Vite est un outil de construction frontend nouvelle génération qui offre un développement extrêmement rapide. Il est utilisé comme serveur de développement et outil de build pour l'application React.

Shadcn/UI
Shadcn/UI est une collection de composants UI réutilisables, construite avec Radix UI et Tailwind CSS. Elle fournit des composants accessibles et personnalisables pour React.

Zustand
Zustand est une bibliothèque de gestion d'état pour React, offrant une API simple et légère pour la gestion du state global de l'application.

TanStack Query
TanStack Query est une bibliothèque de gestion des données serveurs pour React, facilitant la récupération, la mise en cache et la synchronisation des données.

Backend
Node.js
Node.js est un environnement d'exécution JavaScript côté serveur basé sur le moteur V8 de Google Chrome. Il permet de développer des applications web performantes et évolutives grâce à son modèle asynchrone et non bloquant. Il est utilisé pour créer des API REST et gérer les requêtes serveur.

Express.js
Express.js, ou simplement Express, est un framework d'application web côté serveur pour la construction d'API RESTful avec Node.js. Il est distribué en tant que logiciel libre et open source sous la licence MIT. Il est conçu pour la création d'applications web et d'API. On le considère comme le framework serveur standard de facto pour Node.js.

Prisma
Prisma est un ORM (Object-Relational Mapping) pour Node.js et TypeScript. Il permet de взаимодействовать avec la base de données de manière type-safe et simplifies les opérations de base de données.

Base de données
PostgreSQL
PostgreSQL est un système de gestion de base de données relationnelle objet puissant et open source. Il offre des fonctionnalités avancées comme les transactions, les triggers, les procédures stockées et support JSON. PostgreSQL est utilisé comme SGBD pour stocker toutes les données de l'application.

MongoDB (non utilisé dans ce projet)
Bien que mentionné dans la section initiale, MongoDB n'a pas été utilisé dans ce projet. Nous avons opté pour PostgreSQL pour sa robustesse et sa conformité aux exigences relationnelles.

Bibliothèques supplémentaires
Socket.IO
Socket.IO est une bibliothèque orientée événements pour les applications web en temps réel. Elle permet une communication bidirectionnelle en temps réel entre les clients web et les serveurs. Elle se compose de deux composants : un client et un serveur. Les deux composants ont une API presque identique. Socket.IO est intégré pour les notifications en temps réel.

Nodemailer
Nodemailer est un module pour les applications Node.js qui permet d'envoyer des e-mails facilement. Le projet a été lancé en 2010, à une époque où il n'existait pas d'option raisonnable pour envoyer des messages électroniques. Aujourd'hui, c'est la solution vers laquelle se tournent la plupart des utilisateurs de Node.js par défaut. Nodemailer est utilisé pour l'envoi des emails de confirmation et de notification.

bcryptjs
bcryptjs est une bibliothèque pour le hachage des mots de passe, implémentation en pure JavaScript de bcrypt.

jsonwebtoken
jsonwebtoken permet de créer et vérifier des tokens JWT (JSON Web Token) pour l'authentification.

multer
Multer est un middleware Node.js pour la gestion des fichiers multipart/form-data, utilisé pour l'upload des fichiers.

cors
Cors est un middleware Express pour l'activation du Cross-Origin Resource Sharing.

morgan
Morgan est un middleware de logging pour Express.

dotenv
Dotenv est un module qui charge les variables d'environnement depuis un fichier .env.

4.2.2 Environnement matériel

Visual Studio Code
Visual Studio Code est un éditeur de code source gratuit et open source développé par Microsoft. Il offre une interface utilisateur personnalisable et intuitive, ainsi que des fonctionnalités avancées telles que la mise en surbrillance syntaxique, la complétion automatique et l'intégration avec divers outils de développement. Il est largement utilisé par les développeurs pour écrire, modifier et déboguer du code dans différents langages de programmation.

Git
Les systèmes de contrôle de version sont une catégorie d'outils logiciels qui aident une équipe logicielle à gérer les modifications du code source au fil du temps. Le logiciel de contrôle de version garde une trace de chaque modification du code dans un type particulier de base de données. Si une erreur est faite, les développeurs peuvent revenir en arrière et comparer les versions antérieures du code pour aider à corriger l'erreur tout en minimisant la perturbation de tous les membres de l'équipe.

GitHub
GitHub est un service web d'hébergement et de gestion de développement de logiciels, utilisant le logiciel de gestion de versions Git. Ce site est développé en Ruby on Rails et Erlang par Chris Wanstrath, PJ Hyett et Tom Preston-Werner. GitHub propose des comptes professionnels payants, ainsi que des comptes gratuits pour les projets de logiciels libres. GitHub est utilisé pour l'hébergement du code source et la collaboration.

Postman
Postman est un outil de développement d'API qui simplifie le processus de test, de documentation et de collaboration. Il permet aux développeurs d'envoyer des requêtes HTTP personnalisées aux API et d'inspecter les réponses correspondantes. C'est un outil puissant et polyvalent pour le développement et le test des API.

Overleaf
Overleaf est une plateforme en ligne populaire pour l'édition et la collaboration de documents scientifiques et académiques. Il est largement utilisé par les chercheurs, les étudiants et les professionnels de divers domaines pour rédiger des articles, des thèses, des rapports et d'autres types de documents scientifiques. Overleaf est utilisé pour la rédaction du rapport de projet de fin d'études.

Outils de modélisation
diagrams.net (anciennement draw.io) est un logiciel de dessin de graphiques multiplateforme développé en HTML5 et JavaScript. Son interface peut être utilisée pour créer des diagrammes tels que des organigrammes, des maquettes, des diagrammes UML, des cartes organisationnelles et des diagrammes réseau. Il est utilisé pour la création des diagrammes UML et des schémas architecturaux.