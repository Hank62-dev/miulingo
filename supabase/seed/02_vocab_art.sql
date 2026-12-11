-- Point words that have a custom illustration (public/images/vocab-art) at it.
-- Words without one keep the Fluent Emoji fallback in public/images/vocab.
update public.vocabularies set image_url = '/images/vocab-art/' || word || '.webp'
where word in ('bread', 'cheese', 'egg', 'rice', 'noodles', 'coffee', 'carrot');
