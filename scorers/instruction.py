"""Did the response do what the prompt asked (length, format, topic)? A keyword/regex heuristic, not an ML model."""

import re

from words import split_words


def clean_text(text):
    """Clean text"""
    return re.sub(r'\s+', ' ', str(text).strip()) if text else ""


def evaluate_word_count(response, prompt):
    """How well the length matches a limit in the prompt. 1.0 if the prompt asks for none."""
    count = len(response.split())
    prompt = prompt.lower()

    def find(pattern):
        match = re.search(pattern, prompt)
        return [int(group) for group in match.groups() if group] if match else None

    def too_short(low):
        return count / low

    def too_long(high):
        return max(0.0, 1.0 - (count - high) / high)

    # Most specific first: a range, then an upper limit, then a lower limit, then a plain number
    if limits := find(r'between (\d+) and (\d+) words?'):
        low, high = limits
        if count < low:
            return too_short(low)
        return too_long(high) if count > high else 1.0

    if limit := find(r'(?:at most|no more than|maximum(?: of)?|up to|under) (\d+) words?|(\d+) words? or (?:less|fewer)'):
        return too_long(limit[0]) if count > limit[0] else 1.0

    if limit := find(r'(?:at least|minimum(?: of)?) (\d+) words?|(\d+) words? or more'):
        return too_short(limit[0]) if count < limit[0] else 1.0

    if limit := find(r'(\d+) words?'):
        return max(0.0, 1.0 - abs(count - limit[0]) / limit[0])

    return 1.0


def evaluate_format_requirements(response, prompt):
    """Check basic format requirements"""
    score = 1.0
    details = {}
    
    # Check bullet points
    if re.search(r'bullet\s*points?|list', prompt.lower()):
        bullet_patterns = [r'^\s*[-*•]\s', r'^\s*\d+\.\s']
        bullet_count = 0
        for pattern in bullet_patterns:
            bullet_count += len(re.findall(pattern, response, re.MULTILINE))
        
        if bullet_count >= 3:
            bullet_score = 1.0
        elif bullet_count >= 1:
            bullet_score = 0.7
        else:
            bullet_score = 0.3
        
        score *= bullet_score
        details['bullets'] = bullet_count
    
    # Check paragraph structure
    if 'paragraph' in prompt.lower():
        sentences = len(re.split(r'[.!?]+', response))
        if sentences >= 3:
            paragraph_score = 1.0
        elif sentences >= 2:
            paragraph_score = 0.8
        else:
            paragraph_score = 0.5
        
        score *= paragraph_score
        details['sentences'] = sentences
    
    return score, details


def evaluate_content_relevance(response, prompt):
    """Simple content relevance check"""
    prompt_words = set(split_words(prompt))
    response_words = set(split_words(response))
    
    # Remove common stop words
    stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'}
    prompt_keywords = prompt_words - stop_words
    response_keywords = response_words - stop_words
    
    if not prompt_keywords:
        return 0.8
    
    overlap = len(prompt_keywords.intersection(response_keywords))
    relevance_score = min(1.0, overlap / len(prompt_keywords) * 2)  # Scale up
    
    return relevance_score


def score(data):
    prompt = clean_text(data.get('prompt', ''))
    response_text = clean_text(data.get('response_text', ''))

    if not response_text:
        raise ValueError("Empty response")
    if not prompt:
        raise ValueError("Empty prompt")

    word_score = evaluate_word_count(response_text, prompt)
    # The raw text keeps its line breaks, which is how bullet points are found
    format_score, format_details = evaluate_format_requirements(data.get('response_text', '').strip(), prompt)
    relevance_score = evaluate_content_relevance(response_text, prompt)

    # Weighted average of the three checks
    final_score = 0.3 * word_score + 0.4 * format_score + 0.3 * relevance_score

    return final_score, {
        'word_count_score': round(word_score, 3),
        'format_score': round(format_score, 3),
        'relevance_score': round(relevance_score, 3),
        'format_details': format_details,
        'response_length': len(response_text.split())
    }
