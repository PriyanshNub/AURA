"""Do the sentences connect, without heavy repetition? A keyword/regex heuristic, not an ML model."""

import re

from words import split_words


def get_sentences(text):
    """Split text into sentences"""
    sentences = re.split(r'[.!?]+', text)
    return [s.strip() for s in sentences if s.strip() and len(s.strip()) > 5]


def calculate_sentence_flow(sentences):
    """Calculate flow between adjacent sentences using word overlap"""
    if len(sentences) < 2:
        return 1.0
    
    similarities = []
    for i in range(len(sentences) - 1):
        words1 = set(split_words(sentences[i]))
        words2 = set(split_words(sentences[i + 1]))
        
        if words1 and words2:
            overlap = len(words1.intersection(words2))
            similarity = overlap / max(len(words1), len(words2))
            similarities.append(similarity)
    
    return sum(similarities) / len(similarities) if similarities else 0.0


def check_transition_words(text):
    """Check for transition words that improve coherence"""
    transitions = [
        'however', 'moreover', 'furthermore', 'therefore', 'consequently',
        'additionally', 'meanwhile', 'nevertheless', 'first', 'second',
        'finally', 'in conclusion', 'for example', 'in contrast'
    ]
    
    found_transitions = 0
    for transition in transitions:
        if re.search(rf'\b{transition}\b', text.lower()):
            found_transitions += 1
    
    return found_transitions


def detect_repetition(text):
    """Detect excessive word repetition"""
    words = split_words(text)
    if not words:
        return 1.0
    
    word_counts = {}
    for word in words:
        if len(word) > 3:  # Skip short words
            word_counts[word] = word_counts.get(word, 0) + 1
    
    if not word_counts:
        return 1.0
    
    max_repetition = max(word_counts.values())
    repetition_ratio = max_repetition / len(words)
    
    # Lower score for higher repetition
    return max(0.0, 1.0 - repetition_ratio * 5)


def score(data):
    response_text = data.get('response_text', '').strip()

    if not response_text:
        raise ValueError("Empty response")

    sentences = get_sentences(response_text)
    if len(sentences) < 2:
        return 0.7, {'message': 'Single sentence response', 'sentence_count': len(sentences)}

    flow_score = calculate_sentence_flow(sentences)
    transition_count = check_transition_words(response_text)
    repetition_score = detect_repetition(response_text)
    transition_score = min(1.0, transition_count / max(1, len(sentences) / 3))

    total = 0.4 * flow_score + 0.3 * transition_score + 0.3 * repetition_score

    return total, {
        'sentence_count': len(sentences),
        'flow_score': round(flow_score, 3),
        'transition_score': round(transition_score, 3),
        'repetition_score': round(repetition_score, 3),
        'transition_count': transition_count
    }
