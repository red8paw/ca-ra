import pytest

from compare import stem_label

KARAOKE = "mel_band_roformer_karaoke_gabox_v2"


@pytest.mark.parametrize(
    ("model", "wav", "label"),
    [
        ("model_bs_roformer_ep_317_sdr_12.9755", "Song_(Vocals)_model.wav", "vocals"),
        ("model_bs_roformer_ep_317_sdr_12.9755", "Song_(Instrumental)_model.wav", "instrumental"),
        (KARAOKE, f"Song_(Vocals)_{KARAOKE}.wav", "lead-vocals"),
        (KARAOKE, f"Song_(Instrumental)_{KARAOKE}.wav", "instrumental-with-backing"),
    ],
)
def test_stem_label(model: str, wav: str, label: str) -> None:
    assert stem_label(model, wav) == label
