"""Design sounds for the illustrated story (03:35–05:08), at absolute film times.

The two plucks quote the same classroom recording used in the opening. They
illustrate finger contacts; they are not a reconstruction of Boya's performance.
Water, moving paper and woodblock contacts are original editorial effects.
"""
import numpy as np
from scipy.signal import butter, sosfilt


def add_history_sound(mix, principal, principal_gain, rate, origin):
    """Mix into the 48 kHz tail. Keep the following listening clip untreated."""
    random = np.random.default_rng(14251876)

    def place(seconds, sound, pan=0):
        first = round((seconds - origin) * rate)
        if sound.ndim == 1:
            gains = np.sqrt([1 - pan, 1 + pan])
            sound = sound[:, None] * gains
        mix[first:first + len(sound)] += sound

    def grain(seconds, low, high):
        noise = random.standard_normal(round(seconds * rate))
        return sosfilt(butter(2, [low, high], fs=rate, btype="bandpass", output="sos"), noise)

    def play_pluck(time, source_start, duration):
        # Begin just before a measured attack. The longest of the two excerpts
        # ends before the next attack at source time 40.700.
        left = round(source_start * rate)
        sound = principal[left:left + round(duration * rate)] * (principal_gain * 0.76)
        sound[:240] *= np.linspace(0, 1, 240)[:, None]
        fade = round(0.08 * rate)
        sound[-fade:] *= np.linspace(1, 0, fade)[:, None]
        place(time, sound)

    def current(time, seconds, peak, pan):
        # Two independently eddying banks. Quiet treble splashes pass through
        # a low wash; the envelope rises with the drawn current and falls away.
        t = np.arange(round(seconds * rate)) / rate
        shape = np.sin(np.pi * t / seconds) ** 1.1
        banks = []
        for phase in [0.3, 2.5]:
            swell = (0.61 + 0.21 * np.sin(t * 1.9 + phase)
                     + 0.12 * np.sin(t * 4.7 - phase))
            wash = grain(seconds, 110, 980) * swell
            bubbles = grain(seconds, 660, 3400) * (0.5 + 0.5 * np.sin(t * 5.1 + phase)) ** 5
            banks.append(shape * (wash + 0.27 * bubbles))
        stereo = np.stack(banks, axis=1)
        stereo *= peak / np.max(np.abs(stereo))
        stereo *= np.sqrt([1 - pan, 1 + pan])
        place(time, stereo)

    def page(time, seconds, peak, pan):
        t = np.arange(round(seconds * rate)) / rate
        phase = t / seconds
        flex = np.sin(np.pi * phase) ** 1.4
        crease = np.exp(-((phase - 0.67) / 0.095) ** 2)
        fibres = grain(seconds, 770, 6200)
        body = grain(seconds, 150, 1500)
        sound = fibres * (0.40 * flex + 0.70 * crease) + body * flex
        place(time, sound * peak / np.max(np.abs(sound)), pan)

    def press(time, peak, pan):
        seconds = 0.32
        t = np.arange(round(seconds * rate)) / rate
        contact = grain(seconds, 190, 2100) * np.exp(-t * 88)
        wood = (0.56 * np.sin(2 * np.pi * 123 * t) * np.exp(-t * 25)
                + 0.27 * np.sin(2 * np.pi * 283 * t) * np.exp(-t * 42))
        sound = (contact + wood) * np.minimum(1, t / 0.003)
        place(time, sound * peak / np.max(np.abs(sound)), pan)

    play_pluck(217.68, 39.70, 0.90)
    current(226.95, 14.75, 0.140, -0.12)
    page(254.55, 0.72, 0.048, 0.12)
    page(263.14, 0.84, 0.072, -0.30)
    page(265.58, 1.23, 0.083, -0.12)
    page(268.46, 1.08, 0.125, 0.24)
    press(270.35, 0.14, 0.04)
    page(273.85, 0.56, 0.045, -0.13)
    page(276.84, 0.40, 0.063, 0.12)
    play_pluck(282.17, 43.65, 0.80)
    press(297.00, 0.085, -0.12)
    current(302.42, 5.48, 0.105, 0.13)
