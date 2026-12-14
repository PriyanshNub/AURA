"""Are the factual claims supported by the context? A keyword/regex heuristic, not an ML model."""

import re

from words import split_words


# A sentence counts as a factual claim if it contains one of these
FACTUAL = r'\b(?:is|are|was|were|will be|has|have|had|according to|research shows|studies)\b|\b\d+%|\bin \d{4}\b'


def extract_factual_claims(text):
    """The first 5 sentences that state something as fact"""
    # Split after . ! ? followed by a space (so "2.1" stays whole), or at a line break
    sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+|\n+', text)]
    return [s for s in sentences if re.search(FACTUAL, s, re.IGNORECASE)][:5]


def check_context_support(claims, context):
    """Check if claims are supported by context"""
    if not context or not claims:
        return []
    
    supported_claims = []
    for claim in claims:
        claim_words = set(split_words(claim))
        context_words = set(split_words(context))
        
        # Remove common words
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'}
        claim_keywords = claim_words - stop_words
        
        if claim_keywords:
            overlap = len(claim_keywords.intersection(context_words))
            support_ratio = overlap / len(claim_keywords)
            
            if support_ratio >= 0.3:  # At least 30% overlap
                supported_claims.append(claim)
    
    return supported_claims


def detect_hallucination_indicators(text):
    """Detect patterns that might indicate hallucination"""
    hallucination_patterns = [
        r'\b(?:definitely|certainly|absolutely|clearly|obviously)\b.*\b(?:will|must|always)\b',
        r'\bexactly \d+%\b',  # Very specific percentages without source
        r'\b(?:all|every|never|always|no one|everyone)\b.*\b(?:agree|believe|know)\b',
        r'\b(?:recent studies|new research|experts)\b.*(?:without citing)',
    ]
    
    indicators = 0
    for pattern in hallucination_patterns:
        if re.search(pattern, text.lower()):
            indicators += 1
    
    return indicators


def score(data):
    response_text = data.get('response_text', '').strip()
    context = data.get('context', '').strip()

    if not response_text:
        raise ValueError("Empty response")

    claims = extract_factual_claims(response_text)
    if not claims:
        # Nothing factual was claimed, so there is little to get wrong
        return 0.9, {'message': 'No factual claims detected', 'claims_count': 0}

    indicators = detect_hallucination_indicators(response_text)
    penalty = min(0.3, indicators * 0.1)

    if not context:
        # Nothing to check the claims against: a neutral score, minus any over-confidence
        return 0.7 - penalty, {'message': 'No context provided', 'default_score': True,
                               'claims_count': len(claims), 'hallucination_indicators': indicators}

    supported_claims = check_context_support(claims, context)
    support_ratio = len(supported_claims) / len(claims)

    return max(0.0, support_ratio - penalty), {
        'claims_count': len(claims),
        'supported_claims_count': len(supported_claims),
        'support_ratio': round(support_ratio, 3),
        'hallucination_indicators': indicators,
        'context_available': True,
        'claims_sample': claims[:3]
    }
