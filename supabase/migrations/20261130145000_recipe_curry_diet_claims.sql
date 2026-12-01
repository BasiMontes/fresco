-- FRESCO-1331 / QAFRESCO-39 (owner approved the texts on 2026-11-30): ten curry descriptions claimed "apta vegana, sin gluten"
-- after 20261104110000 and 20261104120000 had withdrawn those labels. The claim sentence goes; labels, allergens and
-- ingredients stay. Each row changes only while it still holds the old value.

update public.recipes as r
set descripcion_corta = v.new_value
from (
  values
    ('2432ad18-7b8f-41cd-95cf-0136a78605b1', 'Curry de leche de coco con semillas de calabaza, apta vegana, sin gluten, sin lácteos y keto.', 'Curry de leche de coco con semillas de calabaza.'),
    ('2a34a85b-b46b-4323-b2fc-1b78b12b4540', 'Curry de leche de coco picante con jengibre, apta vegana, sin gluten, sin lácteos y keto.', 'Curry de leche de coco picante con jengibre.'),
    ('3327228a-0d15-4213-947a-1deba9c5dd9c', 'Tofu al curry verde con leche de coco y aceitunas, apta vegana, sin gluten, sin lácteos y keto.', 'Tofu al curry verde con leche de coco y aceitunas.'),
    ('641dcbb0-db1d-4477-9f20-8426881f8fe2', 'Tofu al curry verde con leche de coco y lima, apta vegana, sin gluten, sin lácteos y keto.', 'Tofu al curry verde con leche de coco y lima.'),
    ('9bb2cdf5-b7f3-496c-bc24-2668b07d00f9', 'Tofu al curry verde con leche de coco picante y jengibre, apta vegana, sin gluten, sin lácteos y keto.', 'Tofu al curry verde con leche de coco picante y jengibre.'),
    ('af1ac972-f31f-45ae-9871-66e7dabcb416', 'Curry de leche de coco con lima, apta vegana, sin gluten, sin lácteos y keto.', 'Curry de leche de coco con lima.'),
    ('c6ed8f1e-346a-4dd9-8c87-4183eabeee9a', 'Curry de leche de coco con cilantro fresco, apta vegana, sin gluten, sin lácteos y keto.', 'Curry de leche de coco con cilantro fresco.'),
    ('c8672459-7604-4626-a08e-6cacb641ea5b', 'Tofu al curry verde con leche de coco y cilantro fresco, apta vegana, sin gluten, sin lácteos y keto.', 'Tofu al curry verde con leche de coco y cilantro fresco.'),
    ('de4879ad-fec3-4e29-98e4-e5411786916c', 'Tofu al curry verde con leche de coco y semillas de calabaza, apta vegana, sin gluten, sin lácteos y keto.', 'Tofu al curry verde con leche de coco y semillas de calabaza.'),
    ('e6795c3e-3a40-489d-aea3-8de3533fdf5a', 'Curry de leche de coco con aceitunas, apta vegana, sin gluten, sin lácteos y keto.', 'Curry de leche de coco con aceitunas.')
) as v (id, old_value, new_value)
where r.id = v.id::uuid and r.descripcion_corta = v.old_value;
