"""
Contenus initiaux du portail, rédigés à partir des documents officiels du RSU :
Manuel du RSU (révision mars 2025), Projet de stratégie de déploiement (14.03.2025),
Résumé méthodologique PMT et présentation « Fonctionnement du RSU » (novembre 2026).

⚠ Les dates, lieux et indicateurs doivent être relus et validés par l'UGRSU avant la mise en ligne.
Les photographies sont des images d'illustration libres de droits (licence Unsplash) à remplacer
par les photos de terrain de l'INSEED depuis l'espace d'administration.

Usage : python manage.py seed_rsu [--reset]
"""
import datetime as dt

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.activities.models import Activity
from apps.articles.models import Article, Category
from apps.media.models import Album, MediaItem
from apps.pages.models import FAQ, KeyFigure, Page, SiteSettings
from apps.partners.models import Partner
from apps.publications.models import Publication


def img(pid, w=1600):
    return f"https://images.unsplash.com/photo-{pid}?auto=format&fit=crop&w={w}&q=80"


PHOTOS = {
    "village_femmes": "1781427012209-7667265cf769",
    "groupe_arbre": "1785355805901-36633b1ad494",
    "foule_femmes_enfants": "1785355805928-07e2b0d58ff3",
    "enfants_terrain": "1728135020024-b617b9f96394",
    "cases_paysage": "1759217801409-f95619d6c1e2",
    "zebus_village": "1781292428373-414712cb444a",
    "maison_banco": "1795075763678-6ab213090695",
    "marche_tomates": "1734255026082-82fdc81991f0",
    "femme_seau": "1680713660046-67b7350ed679",
    "femmes_voile": "1575486683395-3dd805874474",
    "enfants_assis": "1658129850537-ea7517a9682f",
    "marche_sable": "1603703182693-51a19941fa59",
    "femme_agee": "1772577372038-0946cf7178e9",
    "tablette": "1642929295388-81948818c28f",
    "bureau_telephone": "1726690323438-addd828bbccb",
    "mosquee_sahel": "1781301491051-be3f93924d6d",
    "paysage_tchad": "1676034625780-f662d34ac673",
}
CREDIT = "Photo d'illustration — Unsplash"
ALT = {
    "village_femmes": "Femmes portant leurs enfants dans un village", "groupe_arbre": "Femmes réunies sous un grand arbre",
    "foule_femmes_enfants": "Femmes et enfants réunis en plein air", "enfants_terrain": "Groupe d'enfants dans un village",
    "cases_paysage": "Cases au toit de chaume dans un paysage sec", "zebus_village": "Zébus près d'un village",
    "maison_banco": "Maison en banco au toit de tôle", "marche_tomates": "Étal de tomates sur un marché",
    "femme_seau": "Femme portant un seau sur la tête", "femmes_voile": "Femmes en voile dans la rue",
    "enfants_assis": "Enfants assis au sol", "marche_sable": "Personnes en tenue traditionnelle marchant sur le sable",
    "femme_agee": "Femme âgée portant une bassine", "tablette": "Femme utilisant une tablette",
    "bureau_telephone": "Agent travaillant à son bureau", "mosquee_sahel": "Mosquée dans un paysage sahélien",
    "paysage_tchad": "Paysage du Tchad",
}


def d(y, m, day=1, h=9):
    return timezone.make_aware(dt.datetime(y, m, day, h, 0))


class Command(BaseCommand):
    help = "Charge les contenus initiaux du portail RSU (pages, actualités, activités, FAQ, partenaires…)."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Supprime d'abord les contenus existants.")

    @transaction.atomic
    def handle(self, *args, reset=False, **opts):
        if reset:
            for M in (MediaItem, Album, Article, Category, Activity, Publication, Partner, FAQ, KeyFigure, Page):
                M.objects.all().delete()
        self.settings()
        self.pages()
        self.figures()
        self.partners()
        self.news()
        self.activities()
        self.publications()
        self.faqs()
        self.gallery()
        self.stdout.write(self.style.SUCCESS("Contenus initiaux chargés. Pensez à les faire valider par l'UGRSU."))

    # ------------------------------------------------------------------
    def settings(self):
        s = SiteSettings.load()
        s.address = "Institut National de la Statistique, des Études Économiques et Démographiques (INSEED), N'Djamena, Tchad"
        s.email = s.email or "contact@rsu.td"
        s.message_author = s.message_author or "Unité de gestion du RSU"
        s.message_role = s.message_role or "INSEED — Registre Social Unifié"
        s.message_text = s.message_text or (
            "<p>Le Registre Social Unifié est un bien public au service de tous les acteurs de la protection "
            "sociale. Il permet à l'État et à ses partenaires de mieux connaître les ménages pauvres et vulnérables "
            "afin que l'aide parvienne à ceux qui en ont le plus besoin, de manière objective, équitable et "
            "transparente.</p><p>Ce portail rend compte de nos activités, de nos méthodes et de l'avancement du "
            "déploiement du registre sur l'ensemble du territoire national.</p>"
        )
        s.save()

    def pages(self):
        P = {}
        P["accueil"] = dict(
            title="Registre Social Unifié du Tchad",
            subtitle="Mieux connaître les ménages pauvres et vulnérables pour que l'aide parvienne à ceux qui en ont le plus besoin.",
            hero_external=img(PHOTOS["village_femmes"], 2000),
            content="<p>Le Registre Social Unifié (RSU) est un système d'information national qui recense les ménages "
                    "tchadiens et identifie les ménages pauvres et très pauvres. Il sert de référence commune pour le "
                    "ciblage, la planification et la coordination des programmes de protection sociale.</p>",
            sections={
                "hero_kicker": "INSEED · Protection sociale",
                "intro_title": "Un outil commun pour toutes les interventions sociales ciblées",
                "pillars": [
                    {"title": "Identifier", "text": "Recenser les ménages et caractériser les segments les plus pauvres de la population."},
                    {"title": "Cibler", "text": "Appuyer les programmes sociaux dans la sélection objective et transparente de leurs bénéficiaires."},
                    {"title": "Coordonner", "text": "Réduire les doublons et les lacunes entre programmes, et réagir plus vite en cas de crise."},
                ],
                "process": [
                    {"title": "Cartographie", "text": "Repérage de toutes les localités de la zone d'intervention à partir du fichier des villages du RGPH-3."},
                    {"title": "Collecte", "text": "Dénombrement puis enquête de chaque ménage sur tablette avec le questionnaire harmonisé."},
                    {"title": "Traitement", "text": "Contrôles de cohérence, apurement des données et calcul du score PMT."},
                    {"title": "Mise à disposition", "text": "Listes de ménages potentiellement éligibles transmises aux programmes selon leurs propres critères."},
                ],
                "notice": "Être enregistré dans le RSU ne signifie pas que le ménage est ou sera bénéficiaire d'un programme : ce sont les programmes qui fixent leurs critères d'éligibilité.",
            },
            seo_description="Portail officiel du Registre Social Unifié du Tchad (INSEED) : missions, activités, actualités et publications.",
        )
        P["a-propos"] = dict(
            title="À propos du RSU",
            subtitle="Un instrument national de la Stratégie Nationale de Protection Sociale, ancré à l'INSEED depuis 2019.",
            hero_external=img(PHOTOS["groupe_arbre"], 2000),
            content="<p>Le Registre Social Unifié (RSU) constitue un outil essentiel de la lutte contre la pauvreté et "
                    "de l'amélioration des conditions de vie des ménages pauvres et vulnérables au Tchad. Il s'agit "
                    "d'un système d'information qui permet de recenser les ménages tchadiens et d'identifier les "
                    "ménages pauvres et très pauvres pouvant servir à toutes les interventions sociales ciblées.</p>",
            sections={
                "context": "<p>La lutte contre la pauvreté et la vulnérabilité est un enjeu majeur du développement du Tchad. "
                           "Avec sa première Stratégie Nationale de Protection Sociale (SNPS), adoptée en juillet 2015, le "
                           "Gouvernement a placé la protection sociale au cœur de ses politiques. La SNPS porte une vision "
                           "claire : à l'horizon 2030, toute personne résidant au Tchad doit mener une vie décente et digne, "
                           "fondée sur des principes d'équité et de justice sociale.</p>",
                "why": [
                    "Les ressources disponibles pour l'aide sociale sont limitées et doivent atteindre en priorité les ménages les plus nécessiteux.",
                    "Chaque programme collectait jusque-là ses propres données, avec des coûts élevés et des doublons.",
                    "Un standard national de mesure de la pauvreté évite la subjectivité et les risques de favoritisme.",
                    "Les ménages pauvres sont les plus exposés aux chocs : disposer de données à jour permet de leur porter secours rapidement.",
                ],
                "mission": "Optimiser la coordination des programmes de protection sociale et lutter contre la pauvreté, en renforçant les liens entre programmes afin de réduire les duplications et les lacunes, tout en maximisant l'inclusion des personnes pauvres ou vulnérables.",
                "vision": "Une base de données centralisée, dynamique et à jour regroupant les informations socio-économiques des ménages tchadiens, capable d'interagir avec d'autres systèmes pour faciliter la conception, la mise en œuvre et le suivi des programmes de protection sociale.",
                "role": [
                    {"title": "Référence nationale", "text": "Un standard commun de ciblage pour l'État, les partenaires techniques et financiers et les ONG."},
                    {"title": "Instrument transversal", "text": "Éducation, santé, nutrition, sécurité alimentaire : chaque programme applique ses propres filtres à une base unique."},
                    {"title": "Protection sociale adaptative", "text": "Une réponse plus rapide aux chocs climatiques, sanitaires ou liés aux déplacements de populations."},
                ],
                "timeline": [
                    {"year": "2015", "text": "Adoption de la première SNPS et décision de créer un Registre Social Unifié."},
                    {"year": "2016", "text": "Lancement du programme de filets sociaux appuyé par la Banque mondiale ; le RSU est rattaché à la Cellule des Filets Sociaux (CFS)."},
                    {"year": "2017", "text": "Arrêté n°038 du 23 septembre 2017 : le questionnaire harmonisé devient obligatoire pour la collecte de données sur les ménages."},
                    {"year": "2018", "text": "Élaboration d'un premier manuel de procédures opérationnelles du registre."},
                    {"year": "2019", "text": "Arrêté n°010 du 10 février 2019 : création de l'Unité de gestion du RSU au sein de l'INSEED."},
                    {"year": "2024", "text": "Mise à jour du questionnaire harmonisé et des coefficients du PMT avec les partenaires."},
                    {"year": "2025", "text": "Révision du Manuel du RSU et élaboration d'un projet de stratégie de déploiement national."},
                ],
                "anchoring": "<p>Le RSU a été transféré à l'INSEED par l'arrêté n°010/PR/MEPD/SE/DG/INSEED/2019 du 10 février 2019, qui crée l'Unité de gestion du Registre Social Unifié (UGRSU). Ce choix repose sur les compétences techniques de l'Institut dans la gestion et l'exploitation de grandes bases de données, et sur sa neutralité vis-à-vis des programmes sociaux.</p><p>Le dispositif est organisé autour d'une coordination générale, d'une équipe technique, d'une supervision permanente, d'un suivi de la qualité et d'équipes de terrain.</p>",
            },
        )
        P["objectifs"] = dict(
            title="Objectifs et méthode",
            subtitle="Répertorier de façon objective les ménages vivant dans l'extrême pauvreté pour un accès équitable et transparent aux programmes sociaux.",
            hero_external=img(PHOTOS["marche_sable"], 2000),
            content="<p>L'objectif global du RSU est de répertorier, de façon objective, les ménages vivant dans l'extrême "
                    "pauvreté au Tchad, pour leur permettre d'accéder de façon équitable et transparente à des programmes "
                    "de protection sociale.</p>",
            sections={
                "specific": [
                    "Identifier et caractériser les segments les plus pauvres de la population.",
                    "Appuyer les programmes sociaux dans la sélection de leurs bénéficiaires.",
                    "Servir d'outil de planification pour les politiques de soutien aux ménages pauvres.",
                    "Réduire les coûts liés au ciblage et à la sélection des bénéficiaires.",
                    "Faciliter la mise en œuvre rapide de programmes de protection sociale adaptative.",
                ],
                "principles": [
                    {"title": "Une définition nationale de la pauvreté", "text": "Le RSU s'appuie sur le seuil de pauvreté estimé par l'ECOSIT, fondé sur un besoin de 2 400 kcal par jour et par adulte, soit 237 942 FCFA par an et par personne."},
                    {"title": "Une méthode harmonisée", "text": "Un questionnaire harmonisé, obligatoire depuis 2017 pour tous les acteurs qui collectent des données sur les ménages dans le domaine social."},
                    {"title": "Le test multidimensionnel des moyens d'existence (PMT)", "text": "Un nombre restreint de caractéristiques faciles à vérifier (logement, biens, composition du ménage…) permet d'estimer le niveau de vie et de classer les ménages."},
                    {"title": "Un système d'information", "text": "Stockage, mise à jour, filtrage et production de statistiques au service de tous les programmes sociaux."},
                ],
                "pmt_steps": [
                    {"title": "Contrôles de cohérence", "text": "Exhaustivité et cohérence des données vérifiées dès la saisie sur tablette puis lors de l'apurement."},
                    {"title": "Préparation des variables", "text": "Recodage et regroupement des modalités pour disposer de variables fiables et comparables."},
                    {"title": "Calcul du score", "text": "Un score est calculé pour chaque ménage à partir des coefficients estimés sur les données de l'ECOSIT."},
                    {"title": "Classement", "text": "Les ménages sont classés selon leur score ; les erreurs d'inclusion et d'exclusion sont mesurées."},
                ],
                "deployment": "<p>Le projet de stratégie de déploiement retient la <strong>commune</strong> comme niveau de déploiement, pour concilier exhaustivité et maîtrise des coûts. À court terme, la priorité va aux communes les plus touchées par l'insécurité alimentaire selon le Cadre Harmonisé ; à long terme, les communes seront classées selon la pauvreté, la vulnérabilité et l'exposition aux chocs, grâce aux données du RGPH-3 et de l'ECOSIT.</p>",
            },
        )
        P["activites"] = dict(title="Nos activités", subtitle="Missions de terrain, enrôlement, formations, ateliers et sensibilisation : le RSU en action.",
                              hero_external=img(PHOTOS["foule_femmes_enfants"], 2000))
        P["actualites"] = dict(title="Actualités", subtitle="Informations, communiqués et temps forts du Registre Social Unifié.",
                               hero_external=img(PHOTOS["marche_tomates"], 2000))
        P["publications"] = dict(title="Publications et documentation", subtitle="Rapports, notes techniques, textes de référence et supports de sensibilisation.",
                                 hero_external=img(PHOTOS["bureau_telephone"], 2000))
        P["partenaires"] = dict(title="Partenaires", subtitle="Les institutions et partenaires associés à la mise en œuvre du RSU.",
                                hero_external=img(PHOTOS["groupe_arbre"], 2000))
        P["galerie"] = dict(title="Galerie multimédia", subtitle="Photographies, reportages et vidéos institutionnelles.",
                            hero_external=img(PHOTOS["cases_paysage"], 2000))
        P["faq"] = dict(title="Questions fréquentes", subtitle="Les réponses aux questions les plus courantes sur le Registre Social Unifié.",
                        hero_external=img(PHOTOS["femmes_voile"], 2000))
        P["contact"] = dict(title="Nous contacter", subtitle="L'Unité de gestion du RSU répond aux citoyens, partenaires, médias et chercheurs.",
                            hero_external=img(PHOTOS["paysage_tchad"], 2000))
        for slug, data in P.items():
            Page.objects.update_or_create(slug=slug, defaults=data)

    def figures(self):
        if KeyFigure.objects.exists():
            return
        rows = [
            ("2015", "Création du registre", "Décidée avec la première Stratégie Nationale de Protection Sociale.", "Manuel du RSU, 2025"),
            ("2019", "Ancrage à l'INSEED", "Unité de gestion créée par l'arrêté n°010 du 10 février 2019.", "Arrêté n°010/PR/MEPD/SE/DG/INSEED/2019"),
            ("20 %", "des ménages enrôlés", "Part estimée des ménages du pays déjà enregistrés dans le RSU.", "UGRSU, novembre 2026"),
            ("652 FCFA", "seuil de pauvreté journalier", "Par personne et par jour, soit 237 942 FCFA par an (ECOSIT).", "Manuel du RSU, 2025"),
        ]
        for i, (v, l, desc, src) in enumerate(rows):
            KeyFigure.objects.create(value=v, label=l, description=desc, source=src, order=i)

    def partners(self):
        if Partner.objects.exists():
            return
        rows = [
            ("Institut National de la Statistique, des Études Économiques et Démographiques", "INSEED", "etat",
             "Institut national chargé de la production et de la diffusion des statistiques officielles.",
             "Abrite l'Unité de gestion du RSU depuis 2019 ; assure la collecte, le traitement, la sécurité et la mise à disposition des données.", ""),
            ("Ministère des Finances, du Budget, de l'Économie, du Plan et de la Coopération Internationale", "MFBEPCI", "etat",
             "Ministère de tutelle de l'INSEED.", "Assure la tutelle institutionnelle du dispositif.", ""),
            ("Cellule des Filets Sociaux", "CFS", "programme",
             "Structure chargée du programme national de filets sociaux.",
             "Premier ancrage du RSU ; a développé le questionnaire harmonisé et le premier manuel du registre.", ""),
            ("Banque mondiale", "BM", "ptf", "Institution financière internationale de développement.",
             "Appui aux filets sociaux et à la collecte (solution CAPI Survey Solutions), et aux projets PARCA et PRAPS.",
             "https://www.worldbank.org/fr/country/chad"),
            ("Fonds des Nations Unies pour l'enfance", "UNICEF", "onu", "Agence des Nations Unies pour les droits de l'enfant.",
             "Appui à l'extension du RSU au Kanem, au Barh El Gazal et à N'Djamena (2024-2025).",
             "https://www.unicef.org/chad/"),
            ("Programme Alimentaire Mondial", "PAM", "onu", "Agence des Nations Unies pour l'assistance alimentaire.",
             "Appui à l'extension du RSU au Kanem, au Barh El Gazal et à N'Djamena (2024-2025).",
             "https://fr.wfp.org/pays/tchad"),
            ("Projet d'Appui aux Réfugiés et aux Communautés d'Accueil", "PARCA", "programme",
             "Projet appuyant les réfugiés et les communautés hôtes.",
             "Enrôlement des ménages dans les camps et sites de réfugiés et les localités environnantes.", ""),
            ("Projet Régional d'Appui au Pastoralisme au Sahel", "PRAPS", "programme",
             "Projet régional d'appui aux populations pastorales.", "Extension du RSU dans plusieurs communes.", ""),
            ("CNAS", "CNAS", "etat", "Partenaire national de la protection sociale.",
             "Extension du RSU dans plusieurs communes (2024-2025).", ""),
        ]
        for i, (n, a, k, desc, role, web) in enumerate(rows):
            Partner.objects.create(name=n, acronym=a, kind=k, description=desc, role=role, website=web, order=i)

    def news(self):
        if Article.objects.exists():
            return
        cats = {c: Category.objects.get_or_create(name=c, defaults={"order": i})[0]
                for i, c in enumerate(["Institutionnel", "Opérations", "Méthodologie", "Partenariats", "Communiqués"])}
        rows = [
            dict(
                title="Le fonctionnement du RSU et le processus d'enregistrement des ménages présentés à N'Djamena",
                category=cats["Institutionnel"], featured=True, publish_at=d(2026, 11, 24),
                cover_external=img(PHOTOS["tablette"]), cover_alt="Agente travaillant sur une tablette",
                excerpt="L'INSEED a présenté la méthodologie de collecte du RSU, l'apport du RGPH-3, la configuration institutionnelle et les défis à relever.",
                content="<p>En novembre 2026, l'Unité de gestion du Registre Social Unifié (UGRSU) de l'INSEED a présenté à N'Djamena le "
                        "fonctionnement du registre et le processus d'enregistrement des ménages.</p>"
                        "<h2>Une collecte en trois phases</h2><p>La base du RSU est alimentée par une démarche en trois temps : la "
                        "<strong>cartographie</strong>, pour repérer toutes les localités de la zone d'intervention ; la "
                        "<strong>collecte</strong>, qui comprend le recrutement, la formation et l'enquête sur tablette ; et le "
                        "<strong>traitement</strong>, qui permet d'apurer les données et de calculer le score PMT.</p>"
                        "<h2>Une sensibilisation à chaque étape</h2><p>Les autorités administratives sont informées par courrier officiel avant "
                        "le terrain, puis les équipes informent les autorités locales jusqu'au niveau du village pendant la collecte. "
                        "La présentation de la liste des bénéficiaires aux communautés relève du partenaire qui met en œuvre le programme.</p>"
                        "<blockquote>Être enregistré dans le RSU ne signifie pas être bénéficiaire d'un programme : chaque programme fixe ses propres critères.</blockquote>",
            ),
            dict(
                title="Couverture, financement, interopérabilité : les priorités pour consolider le registre",
                category=cats["Institutionnel"], publish_at=d(2026, 11, 26),
                cover_external=img(PHOTOS["enfants_terrain"]), cover_alt="Enfants dans un village",
                excerpt="Avec environ 20 % des ménages enrôlés, le RSU doit étendre sa couverture et actualiser ses données. Six actions sont envisagées.",
                content="<p>Seuls 20 % environ des ménages sont aujourd'hui enrôlés dans le RSU, et une partie des données a plus de quatre ans. "
                        "Le registre ne dispose pas encore de ligne dédiée dans le budget de l'État ni d'un plan de collecte qui lui soit propre.</p>"
                        "<h2>Six actions à engager</h2><ol>"
                        "<li><strong>Plan de collecte :</strong> finaliser un plan propre au RSU, lié à un plan national d'assistance sociale.</li>"
                        "<li><strong>Financement pérenne :</strong> mobiliser l'État et les partenaires pour des collectes périodiques.</li>"
                        "<li><strong>SIG interopérable :</strong> connecter le RSU aux bases de données des partenaires.</li>"
                        "<li><strong>Matériel :</strong> renforcer l'équipement pour les opérations d'envergure ou d'urgence.</li>"
                        "<li><strong>Identification :</strong> travailler avec l'ANATS sur l'identification physique des personnes.</li>"
                        "<li><strong>Appropriation :</strong> associer l'UGRSU aux collectes conduites par les partenaires.</li></ol>",
            ),
            dict(
                title="Le RGPH-3, socle de l'actualisation du Registre Social Unifié",
                category=cats["Méthodologie"], publish_at=d(2026, 11, 20),
                cover_external=img(PHOTOS["cases_paysage"]), cover_alt="Habitations traditionnelles dans un paysage sahélien",
                excerpt="Le fichier des villages du RGPH-3 remplace celui de 2009 et un extrait des données du recensement servira à actualiser le registre.",
                content="<p>Le troisième Recensement Général de la Population et de l'Habitat (RGPH-3) change la manière dont le RSU sera actualisé. "
                        "Le fichier des villages du RGPH-3 remplace désormais celui du RGPH-2 de 2009 pour la cartographie des zones d'intervention.</p>"
                        "<p>Le RSU n'accède qu'à un extrait du recensement : les variables nécessaires au calcul du PMT et les informations "
                        "d'identification des ménages (localisation, contacts, coordonnées GPS).</p>"
                        "<h2>Deux périodes</h2><ul><li><strong>Jusqu'en août 2027 :</strong> toute demande de données donne lieu à une mise à jour "
                        "sur le terrain avant le calcul du PMT.</li><li><strong>Après août 2027 :</strong> les ménages recensés seront actualisés avec "
                        "une partie du questionnaire harmonisé, les ménages non recensés enquêtés avec le questionnaire complet, en intégrant "
                        "les chocs subis et les aides reçues.</li></ul>",
            ),
            dict(
                title="Stratégie de déploiement : la commune retenue comme niveau d'enrôlement",
                category=cats["Méthodologie"], publish_at=d(2025, 3, 14),
                cover_external=img(PHOTOS["zebus_village"]), cover_alt="Zébus près d'un village",
                excerpt="Le projet de stratégie amendé propose de prioriser les communes selon la pauvreté, la vulnérabilité et l'exposition aux chocs.",
                content="<p>Le projet de stratégie de déploiement du RSU, amendé le 14 mars 2025, vise à étendre progressivement la couverture du "
                        "registre en commençant par les zones les plus vulnérables, jusqu'au recensement complet des ménages.</p>"
                        "<p>Le niveau <strong>communal</strong> est retenu comme niveau de déploiement : il offre un équilibre entre faisabilité "
                        "et maîtrise des coûts d'une collecte exhaustive.</p><h2>Court et long terme</h2><p>À court terme, l'enrôlement se "
                        "concentre sur les communes les plus touchées par l'insécurité alimentaire au sens du Cadre Harmonisé. À long terme, "
                        "les communes seront classées selon trois critères : pauvreté, vulnérabilité démographique (réfugiés, déplacés, "
                        "personnes handicapées ou âgées dépendantes, enfants non scolarisés) et exposition aux chocs.</p>",
            ),
            dict(
                title="Le Manuel du RSU révisé pour harmoniser les pratiques de tous les acteurs",
                category=cats["Communiqués"], publish_at=d(2025, 4, 3),
                cover_external=img(PHOTOS["bureau_telephone"]), cover_alt="Travail de bureau",
                excerpt="Le manuel décrit l'ensemble des processus, de l'enregistrement des ménages à l'utilisation des données par les programmes sociaux.",
                content="<p>L'Unité de gestion du RSU a finalisé la révision initiale du Manuel du Registre Social Unifié. Le document décrit les "
                        "processus, procédures et étapes nécessaires à la construction, à l'opérationnalisation et à l'optimisation du registre.</p>"
                        "<p>Il sert à la fois d'outil de gestion, de référentiel commun pour que les intervenants agissent selon les mêmes normes, "
                        "et de guide de travail pour l'UGRSU. Le manuel sera revu régulièrement pour intégrer les retours d'expérience.</p>",
            ),
            dict(
                title="Le RSU s'étend au Kanem, au Barh El Gazal et à N'Djamena",
                category=cats["Partenariats"], publish_at=d(2025, 12, 15),
                cover_external=img(PHOTOS["foule_femmes_enfants"]), cover_alt="Femmes et enfants réunis en plein air",
                excerpt="Avec l'appui de l'UNICEF et du PAM, puis de la CNAS, du PARCA et du PRAPS, l'enrôlement a été étendu à de nouvelles zones.",
                content="<p>Sur la période 2024-2025, le RSU a été étendu au Kanem, au Barh El Gazal et à N'Djamena avec l'appui de l'UNICEF et du "
                        "PAM. La CNAS, le PARCA et le PRAPS ont également contribué à l'extension du registre dans plusieurs communes.</p>"
                        "<p>Ces opérations s'appuient sur le questionnaire harmonisé et les coefficients du PMT mis à jour en 2024 avec les "
                        "partenaires. Une réflexion est par ailleurs engagée sur un identifiant social unique.</p>",
            ),
        ]
        for r in rows:
            Article.objects.create(status="published", cover_credit=CREDIT, **r)

    def activities(self):
        if Activity.objects.exists():
            return
        rows = [
            ("Présentation du fonctionnement du RSU aux partenaires", "reunion", dt.date(2026, 11, 24), "N'Djamena", "N'Djamena",
             PHOTOS["bureau_telephone"],
             "Séance d'information sur la méthodologie de collecte, l'apport du RGPH-3 et la configuration institutionnelle du RSU."),
            ("Cartographie des localités de la zone d'intervention", "mission", dt.date(2025, 10, 6), "Zone d'intervention PARCA", "",
             PHOTOS["cases_paysage"],
             "Relevé des coordonnées GPS, des contacts des chefs de village et du nombre estimé de ménages dans chaque localité."),
            ("Formation des enquêteurs au questionnaire harmonisé", "formation", dt.date(2025, 9, 15), "N'Djamena", "N'Djamena",
             PHOTOS["tablette"],
             "Questionnaire ménage, fiche de dénombrement et questionnaire communautaire, avec mise en pratique sur tablette (CAPI)."),
            ("Enrôlement des ménages au Kanem", "enrolement", dt.date(2025, 5, 12), "Mao", "Kanem",
             PHOTOS["village_femmes"],
             "Dénombrement des ménages puis enquête exhaustive sur tablette dans les localités retenues, avec l'appui des partenaires."),
            ("Information des autorités locales avant la collecte", "sensibilisation", dt.date(2025, 5, 2), "Moussoro", "Barh El Gazal",
             PHOTOS["groupe_arbre"],
             "Rencontres avec les autorités administratives et traditionnelles pour présenter les objectifs du RSU et le déroulement de l'enquête."),
            ("Atelier de révision du Manuel du RSU", "atelier", dt.date(2025, 3, 10), "N'Djamena", "N'Djamena",
             PHOTOS["marche_sable"],
             "Revue des processus et procédures du registre avec les partenaires afin d'harmoniser les pratiques."),
        ]
        for title, kind, date, loc, prov, pid, summary in rows:
            Activity.objects.create(
                title=title, kind=kind, date=date, location=loc, province=prov, summary=summary,
                description=f"<p>{summary}</p>", cover_external=img(pid), cover_alt=title,
                status="published", publish_at=d(date.year, date.month, date.day),
            )

    def publications(self):
        if Publication.objects.exists():
            return
        rows = [
            ("Manuel du Registre Social Unifié — révision initiale", "reference", dt.date(2025, 4, 3),
             "Processus, procédures et étapes de construction et d'opérationnalisation du RSU."),
            ("Projet de stratégie de déploiement du RSU", "rapport", dt.date(2025, 3, 14),
             "Critères objectifs et plan de déploiement progressif du registre au niveau communal."),
            ("Résumé méthodologique de l'approche PMT", "note-technique", dt.date(2025, 3, 1),
             "Principes du test des moyens d'existence, préparation des données et calcul des erreurs de ciblage."),
            ("Fonctionnement du RSU : processus d'enregistrement des ménages", "presentation", dt.date(2026, 11, 24),
             "Méthodologie de collecte, mise à jour avec le RGPH-3, sensibilisation, configuration institutionnelle et défis."),
        ]
        for t, c, dte, desc in rows:
            # Brouillons : le chargé de communication joint le PDF validé puis publie.
            Publication.objects.create(title=t, category=c, date=dte, description=desc, status="draft")

    def faqs(self):
        if FAQ.objects.exists():
            return
        rows = [
            ("Le RSU", "Qu'est-ce que le Registre Social Unifié (RSU) ?",
             "<p>C'est un système d'information national qui recense les ménages tchadiens et identifie les ménages pauvres et très pauvres. "
             "Il sert de référence commune aux programmes de protection sociale pour cibler leurs interventions.</p>"),
            ("Le RSU", "Pourquoi le RSU a-t-il été créé ?",
             "<p>Pour que les aides sociales, dont les ressources sont limitées, parviennent aux ménages qui en ont le plus besoin, sur la base "
             "de critères objectifs et nationaux, et pour éviter que chaque programme ne refasse ses propres enquêtes.</p>"),
            ("Le RSU", "Qui gère le RSU ?",
             "<p>Le RSU est géré par l'Unité de gestion du Registre Social Unifié (UGRSU), créée au sein de l'INSEED par l'arrêté n°010 du "
             "10 février 2019.</p>"),
            ("Les données", "À quoi servent les informations collectées ?",
             "<p>Elles permettent de calculer un score de niveau de vie (PMT) pour chaque ménage, de produire des statistiques et de transmettre "
             "aux programmes sociaux des listes de ménages potentiellement éligibles selon leurs propres critères.</p>"),
            ("Les données", "Mes données personnelles sont-elles publiées sur ce site ?",
             "<p>Non. Ce portail est un site d'information institutionnelle. Il n'a pas accès à la base opérationnelle du registre et ne publie "
             "aucune donnée individuelle de ménage ou de bénéficiaire.</p>"),
            ("L'enregistrement", "Être enregistré dans le RSU donne-t-il droit à une aide ?",
             "<p>Non. L'enregistrement ne signifie pas qu'un ménage est ou sera bénéficiaire d'un programme. Ce sont les programmes sociaux "
             "qui définissent leurs critères d'éligibilité et qui sélectionnent leurs bénéficiaires.</p>"),
            ("L'enregistrement", "Comment les ménages sont-ils enregistrés ?",
             "<p>Après information des autorités locales, des enquêteurs formés réalisent un dénombrement puis administrent le questionnaire "
             "harmonisé à chaque ménage des localités retenues, sur tablette.</p>"),
            ("Protection sociale", "Quel est le rôle du RSU dans la protection sociale ?",
             "<p>Le RSU est un instrument transversal de la Stratégie Nationale de Protection Sociale : il permet de coordonner les programmes, "
             "de réduire les doublons et de réagir plus rapidement en cas de choc.</p>"),
            ("Contact", "Comment obtenir des informations officielles ?",
             "<p>Consultez les rubriques Actualités et Publications de ce portail ou écrivez à l'Unité de gestion du RSU via le formulaire de la "
             "page Contact.</p>"),
        ]
        for i, (cat, q, a) in enumerate(rows):
            FAQ.objects.create(category=cat, question=q, answer=a, order=i)

    def gallery(self):
        if Album.objects.exists():
            return
        albums = [
            ("Vie des communautés", dt.date(2025, 6, 1), ["village_femmes", "femme_seau", "marche_tomates", "femme_agee", "enfants_assis", "maison_banco"]),
            ("Paysages et localités", dt.date(2025, 5, 1), ["cases_paysage", "zebus_village", "paysage_tchad", "mosquee_sahel", "marche_sable"]),
            ("Rencontres et sensibilisation", dt.date(2025, 5, 2), ["groupe_arbre", "foule_femmes_enfants", "femmes_voile", "enfants_terrain"]),
        ]
        for i, (title, date, keys) in enumerate(albums):
            a = Album.objects.create(
                title=title, date=date, order=i, is_published=True, cover_external=img(PHOTOS[keys[0]], 1200),
                description="Images d'illustration à remplacer par les photographies de terrain de l'INSEED.",
            )
            for j, k in enumerate(keys):
                MediaItem.objects.create(album=a, kind="photo", image_external=img(PHOTOS[k]), credit=CREDIT,
                                         caption="Photo d'illustration", alt=ALT[k], order=j)
