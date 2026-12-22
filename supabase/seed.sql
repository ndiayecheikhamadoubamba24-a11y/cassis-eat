insert into public.prisons (nom, ville, latitude, longitude, heure_limite_commande, heure_livraison) values
 ('Maison d''Arrêt et de Correction de Rebeuss','Dakar',14.6678,-17.4372,'19:00','20:00'),
 ('Maison d''Arrêt des Femmes de Rufisque','Rufisque',14.7161,-17.2738,'19:00','20:00'),
 ('Camp Pénal de Liberté 6','Dakar',14.7214,-17.4589,'19:00','20:00'),
 ('Quartier Spécial de Cap Manuel','Dakar',14.6542,-17.4321,'19:00','20:00'),
 ('Centre de Réinsertion de Fort B (Hann)','Dakar',14.7102,-17.4320,'19:00','20:00'),
 ('Maison d''Arrêt et de Correction de Thiès','Thiès',14.7903,-16.9260,'18:30','19:30'),
 ('Maison d''Arrêt et de Correction de Saint-Louis','Saint-Louis',16.0245,-16.5008,'18:00','19:00'),
 ('Maison d''Arrêt et de Correction de Kaolack','Kaolack',14.1500,-16.0833,'18:00','19:00');

insert into public.produits (type, nom, description, prix, regime_compatible, image_url) values
 ('repas','Thiéboudienne','Riz au poisson, légumes frais',2500,'{normal}','https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=600&h=400&fit=crop'),
 ('repas','Poulet Yassa','Poulet mariné oignons-citron, riz blanc',2500,'{normal,diabetique}','https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=600&h=400&fit=crop'),
 ('repas','Mafé','Ragoût sauce arachide, riz',2500,'{normal}','https://images.unsplash.com/photo-1574484284002-952d92456975?w=600&h=400&fit=crop'),
 ('repas','Légumes vapeur & poisson grillé','Menu adapté diabétiques',3000,'{normal,diabetique,autre}','https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&h=400&fit=crop'),
 ('repas','Sandwich complet','Pain, viande, crudités',1500,'{normal}','https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=600&h=400&fit=crop'),
 ('boisson','Eau minérale 1,5 L','Bouteille scellée',500,'{normal,diabetique,autre}','https://images.unsplash.com/photo-1548839140-29a749e1cf4d?w=600&h=400&fit=crop'),
 ('boisson','Jus de bissap','Sans sucre ajouté',800,'{normal,diabetique}','https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&h=400&fit=crop'),
 ('hygiene','Kit hygiène','Savon, dentifrice, brosse à dents',3500,'{normal,diabetique,autre}','https://images.unsplash.com/photo-1584305574647-0cc949a2bb9f?w=600&h=400&fit=crop'),
 ('hygiene','Savon','Pain de savon 200 g',500,'{normal,diabetique,autre}','https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&h=400&fit=crop');
