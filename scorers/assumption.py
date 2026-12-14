"""Does the response state things the prompt and context never said? A keyword/regex heuristic, not an ML model."""

import re

from words import split_words


def detect_assumption_patterns(text):
    """Detect patterns that indicate assumptions"""
    assumption_patterns = [
        r'\b(?:obviously|clearly|certainly|definitely|undoubtedly)\b',
        r'\b(?:all|every|never|always|no one|everyone)\b.*\b(?:are|is|will|would)\b',
        r'\b(?:most|many) (?:people|users|customers)\b.*\b(?:prefer|want|need|like)\b',
        r'\b(?:typically|usually|generally|commonly)\b',
        r'\bit is (?:clear|obvious|certain) that\b',
        r'\bwithout a doubt\b',
        r'\b(?:will|would|should|must) (?:be|have|result|lead)\b.*\b(?:because|since)\b'
    ]
    
    assumptions = []
    sentences = re.split(r'[.!?]+', text)
    
    for sentence in sentences:
        sentence = sentence.strip()
        if len(sentence) < 10:  # Skip very short sentences
            continue
            
        assumption_score = 0
        for pattern in assumption_patterns:
            if re.search(pattern, sentence.lower()):
                assumption_score += 1
        
        if assumption_score > 0:
            assumptions.append(sentence)
    
    return assumptions


def check_assumption_support(assumptions, prompt, context):
    """Check if assumptions are supported by provided context"""
    if not assumptions:
        return [], 1.0
    
    support_sources = []
    if prompt:
        support_sources.extend(re.split(r'[.!?]+', prompt))
    if context:
        support_sources.extend(re.split(r'[.!?]+', context))
    
    if not support_sources:
        return assumptions, 0.0  # All assumptions unsupported
    
    supported_assumptions = []
    
    for assumption in assumptions:
        assumption_words = set(split_words(assumption))
        # Remove common words
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'}
        assumption_keywords = assumption_words - stop_words
        
        for source in support_sources:
            source_words = set(split_words(source))
            if assumption_keywords:
                overlap = len(assumption_keywords.intersection(source_words))
                support_ratio = overlap / len(assumption_keywords)
                
                if support_ratio >= 0.4:  # 40% keyword overlap considered support
                    supported_assumptions.append(assumption)
                    break
    
    unsupported = [a for a in assumptions if a not in supported_assumptions]
    support_score = len(supported_assumptions) / len(assumptions) if assumptions else 1.0
    
    return unsupported, support_score


def score(data):
    response_text = data.get('response_text', '').strip()
    prompt = data.get('prompt', '').strip()
    context = data.get('context', '').strip()

    if not response_text:
        raise ValueError("Empty response")

    assumptions = detect_assumption_patterns(response_text)
    if not assumptions:
        return 1.0, {'message': 'No assumptions detected', 'assumptions_count': 0}

    # Higher score means fewer unsupported assumptions
    unsupported, support_score = check_assumption_support(assumptions, prompt, context)

    return support_score, {
        'assumptions_count': len(assumptions),
        'supported_count': len(assumptions) - len(unsupported),
        'unsupported_count': len(unsupported),
        'support_ratio': round(support_score, 3),
        'assumptions_sample': assumptions[:3],
        'unsupported_sample': unsupported[:2]
    }
