from pipeline.transcribe import job_name, segments_from_transcribe


def test_job_name_is_unique_and_safe():
    a, b = job_name("r1"), job_name("r1")
    assert a != b and a.startswith("andaaz-r1-")
    assert all(c.isalnum() or c in "-_." for c in a)


def test_segments_group_words_by_pause_and_punctuation():
    items = [
        {"type": "pronunciation", "start_time": "0.5", "end_time": "0.9", "alternatives": [{"content": "thoda"}]},
        {"type": "pronunciation", "start_time": "1.0", "end_time": "1.3", "alternatives": [{"content": "sa"}]},
        {"type": "pronunciation", "start_time": "1.4", "end_time": "1.8", "alternatives": [{"content": "ghee"}]},
        {"type": "punctuation", "alternatives": [{"content": "."}]},
        {"type": "pronunciation", "start_time": "5.0", "end_time": "5.4", "alternatives": [{"content": "ab"}]},
        {"type": "pronunciation", "start_time": "5.5", "end_time": "5.9", "alternatives": [{"content": "gajar"}]},
    ]
    out = segments_from_transcribe({"results": {"items": items}})
    assert out == [{"startSec": 0.5, "endSec": 1.8, "text": "thoda sa ghee."}, {"startSec": 5.0, "endSec": 5.9, "text": "ab gajar"}]


def test_segments_empty_transcript():
    assert segments_from_transcribe({"results": {"items": []}}) == []
