"""Splitting text into words, shared by the scorers."""

import re


def split_words(text):
    """Lowercase words without punctuation: "Paris, France." -> ['paris', 'france']. Keeps "2.1" and "don't"."""
    return re.findall(r"\w+(?:[.']\w+)*", text.lower())
