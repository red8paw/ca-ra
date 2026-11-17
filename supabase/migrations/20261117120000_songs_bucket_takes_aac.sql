-- D63: the worker uploads AAC in .m4a (audio/mp4). mp3 stays allowed: the fake's sample paths and the
-- test fixtures use it, and only the worker writes audio (rule 19).
update storage.buckets
set allowed_mime_types = array['audio/mpeg', 'audio/mp4', 'application/json']
where id = 'songs';
