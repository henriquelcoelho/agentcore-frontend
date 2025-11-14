"""Utility functions for Python services"""
import sys
import json
from typing import Dict, Any, Callable

def success_response(data: Any) -> Dict[str, Any]:
    """Create success response"""
    return {
        'success': True,
        'data': data
    }

def error_response(error: str) -> Dict[str, Any]:
    """Create error response"""
    return {
        'success': False,
        'error': error
    }

def handle_service_request(handlers: Dict[str, Callable]) -> None:
    """
    Handle service request from stdin
    
    Args:
        handlers: Dictionary mapping method names to handler functions
    """
    try:
        # Read request from stdin
        request = json.loads(sys.stdin.read())
        
        method = request.get('method')
        params = request.get('params', {})
        credentials = request.get('credentials', {})
        
        # Dispatch to appropriate handler
        if method in handlers:
            result = handlers[method](params, credentials)
        else:
            result = error_response(f'Unknown method: {method}')
        
        # Return response via stdout
        print(json.dumps(result))
        sys.exit(0)
        
    except Exception as e:
        print(json.dumps(error_response(str(e))))
        sys.exit(1)
