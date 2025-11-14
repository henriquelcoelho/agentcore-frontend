"""Bedrock Runtime Service - Agent Invocation and RAG"""
import sys
import json
from typing import Dict, Any
from config import get_bedrock_runtime_client
from utils import success_response, error_response, handle_service_request

def invoke_agent(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Invoke agent with input text"""
    client = get_bedrock_runtime_client(credentials)
    
    try:
        response = client.invoke_agent(
            agentId=params['agentId'],
            agentAliasId=params.get('agentAliasId', 'TSTALIASID'),
            sessionId=params.get('sessionId', 'test-session'),
            inputText=params['inputText'],
        )
        
        # Collect all chunks from event stream
        output_text = ''
        for event in response.get('completion', []):
            if 'chunk' in event:
                chunk_data = event['chunk']
                if 'bytes' in chunk_data:
                    output_text += chunk_data['bytes'].decode('utf-8')
        
        return success_response({
            'output': output_text,
            'sessionId': params.get('sessionId', 'test-session'),
        })
    except Exception as e:
        return error_response(str(e))

def retrieve(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Retrieve documents from knowledge base"""
    client = get_bedrock_runtime_client(credentials)
    
    try:
        response = client.retrieve(
            knowledgeBaseId=params['knowledgeBaseId'],
            retrievalQuery={
                'text': params['query']
            },
            retrievalConfiguration={
                'vectorSearchConfiguration': {
                    'numberOfResults': params.get('numberOfResults', 5)
                }
            }
        )
        
        results = []
        for result in response.get('retrievalResults', []):
            results.append({
                'content': result.get('content', {}).get('text', ''),
                'score': result.get('score', 0),
                'location': result.get('location', {}),
                'metadata': result.get('metadata', {}),
            })
        
        return success_response({
            'results': results,
            'nextToken': response.get('nextToken')
        })
    except Exception as e:
        return error_response(str(e))

def retrieve_and_generate(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Retrieve and generate response (RAG)"""
    client = get_bedrock_runtime_client(credentials)
    
    try:
        response = client.retrieve_and_generate(
            input={
                'text': params['query']
            },
            retrieveAndGenerateConfiguration={
                'type': 'KNOWLEDGE_BASE',
                'knowledgeBaseConfiguration': {
                    'knowledgeBaseId': params['knowledgeBaseId'],
                    'modelArn': params.get('modelArn', 'arn:aws:bedrock:us-east-1::foundation-model/anthropic.claude-3-5-sonnet-20241022-v2:0'),
                }
            }
        )
        
        citations = []
        for citation in response.get('citations', []):
            for reference in citation.get('retrievedReferences', []):
                citations.append({
                    'content': reference.get('content', {}).get('text', ''),
                    'location': reference.get('location', {}),
                    'metadata': reference.get('metadata', {}),
                })
        
        return success_response({
            'output': response.get('output', {}).get('text', ''),
            'citations': citations,
            'sessionId': response.get('sessionId'),
        })
    except Exception as e:
        return error_response(str(e))

def get_agent_memory(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Get agent memory"""
    client = get_bedrock_runtime_client(credentials)
    
    try:
        response = client.get_agent_memory(
            agentId=params['agentId'],
            agentAliasId=params.get('agentAliasId', 'TSTALIASID'),
            memoryId=params['memoryId'],
            memoryType=params.get('memoryType', 'SESSION_SUMMARY'),
        )
        
        memory_contents = []
        for content in response.get('memoryContents', []):
            memory_contents.append({
                'sessionSummary': content.get('sessionSummary', {}),
            })
        
        return success_response({
            'memoryContents': memory_contents,
            'nextToken': response.get('nextToken')
        })
    except Exception as e:
        return error_response(str(e))

def delete_agent_memory(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Delete agent memory"""
    client = get_bedrock_runtime_client(credentials)
    
    try:
        response = client.delete_agent_memory(
            agentId=params['agentId'],
            agentAliasId=params.get('agentAliasId', 'TSTALIASID'),
            memoryId=params.get('memoryId'),
        )
        
        return success_response({
            'success': True
        })
    except Exception as e:
        return error_response(str(e))

# Method handlers
HANDLERS = {
    'invoke_agent': invoke_agent,
    'retrieve': retrieve,
    'retrieve_and_generate': retrieve_and_generate,
    'get_agent_memory': get_agent_memory,
    'delete_agent_memory': delete_agent_memory,
}

if __name__ == '__main__':
    handle_service_request(HANDLERS)
