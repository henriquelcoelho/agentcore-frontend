"""Bedrock Agent Service - Agent Management"""
import sys
import json
from typing import Dict, Any
from config import get_bedrock_client
from utils import success_response, error_response, handle_service_request

def create_agent(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Create new agent in Bedrock"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.create_agent(
            agentName=params['name'],
            description=params.get('description', ''),
            foundationModel=params['modelId'],
            instruction=params.get('instructions', ''),
            agentResourceRoleArn=params.get('roleArn', ''),
        )
        
        return success_response({
            'agentId': response['agent']['agentId'],
            'agentArn': response['agent']['agentArn'],
            'agentStatus': response['agent']['agentStatus'],
            'agentName': response['agent']['agentName'],
        })
    except Exception as e:
        return error_response(str(e))

def list_agents(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """List all agents"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.list_agents(maxResults=params.get('limit', 100))
        
        agents = []
        for agent in response.get('agentSummaries', []):
            agents.append({
                'agentId': agent['agentId'],
                'agentName': agent['agentName'],
                'agentStatus': agent['agentStatus'],
                'description': agent.get('description', ''),
                'updatedAt': agent.get('updatedAt').isoformat() if agent.get('updatedAt') else None,
            })
        
        return success_response({
            'agents': agents,
            'nextToken': response.get('nextToken')
        })
    except Exception as e:
        return error_response(str(e))

def get_agent(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Get agent details"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.get_agent(agentId=params['agentId'])
        agent = response['agent']
        
        return success_response({
            'agentId': agent['agentId'],
            'agentArn': agent['agentArn'],
            'agentName': agent['agentName'],
            'agentStatus': agent['agentStatus'],
            'description': agent.get('description', ''),
            'foundationModel': agent.get('foundationModel', ''),
            'instruction': agent.get('instruction', ''),
            'createdAt': agent.get('createdAt').isoformat() if agent.get('createdAt') else None,
            'updatedAt': agent.get('updatedAt').isoformat() if agent.get('updatedAt') else None,
        })
    except Exception as e:
        return error_response(str(e))

def update_agent(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Update agent configuration"""
    client = get_bedrock_client(credentials)
    
    try:
        update_params = {
            'agentId': params['agentId'],
            'agentName': params['name'],
        }
        
        if 'description' in params:
            update_params['description'] = params['description']
        if 'instructions' in params:
            update_params['instruction'] = params['instructions']
        if 'modelId' in params:
            update_params['foundationModel'] = params['modelId']
        if 'roleArn' in params:
            update_params['agentResourceRoleArn'] = params['roleArn']
        
        response = client.update_agent(**update_params)
        
        return success_response({
            'agentId': response['agent']['agentId'],
            'agentStatus': response['agent']['agentStatus'],
        })
    except Exception as e:
        return error_response(str(e))

def delete_agent(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Delete agent"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.delete_agent(
            agentId=params['agentId'],
            skipResourceInUseCheck=params.get('skipResourceInUseCheck', False)
        )
        
        return success_response({
            'agentId': response['agentId'],
            'agentStatus': response['agentStatus'],
        })
    except Exception as e:
        return error_response(str(e))

def prepare_agent(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Prepare agent for use"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.prepare_agent(agentId=params['agentId'])
        
        return success_response({
            'agentId': response['agentId'],
            'agentStatus': response['agentStatus'],
            'preparedAt': response.get('preparedAt').isoformat() if response.get('preparedAt') else None,
        })
    except Exception as e:
        return error_response(str(e))

# Method handlers
HANDLERS = {
    'create_agent': create_agent,
    'list_agents': list_agents,
    'get_agent': get_agent,
    'update_agent': update_agent,
    'delete_agent': delete_agent,
    'prepare_agent': prepare_agent,
}

if __name__ == '__main__':
    handle_service_request(HANDLERS)
