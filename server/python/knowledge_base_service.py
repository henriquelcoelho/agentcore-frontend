"""Knowledge Base Service - KB and Data Source Management"""
import sys
import json
from typing import Dict, Any
from config import get_bedrock_client
from utils import success_response, error_response, handle_service_request

def create_knowledge_base(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Create knowledge base"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.create_knowledge_base(
            name=params['name'],
            description=params.get('description', ''),
            roleArn=params['roleArn'],
            knowledgeBaseConfiguration={
                'type': 'VECTOR',
                'vectorKnowledgeBaseConfiguration': {
                    'embeddingModelArn': params.get('embeddingModelArn', 'arn:aws:bedrock:us-east-1::foundation-model/amazon.titan-embed-text-v1'),
                }
            },
            storageConfiguration={
                'type': params.get('storageType', 'OPENSEARCH_SERVERLESS'),
                'opensearchServerlessConfiguration': {
                    'collectionArn': params.get('collectionArn', ''),
                    'vectorIndexName': params.get('vectorIndexName', 'bedrock-knowledge-base-default-index'),
                    'fieldMapping': {
                        'vectorField': 'bedrock-knowledge-base-default-vector',
                        'textField': 'AMAZON_BEDROCK_TEXT_CHUNK',
                        'metadataField': 'AMAZON_BEDROCK_METADATA',
                    }
                }
            }
        )
        
        return success_response({
            'knowledgeBaseId': response['knowledgeBase']['knowledgeBaseId'],
            'knowledgeBaseArn': response['knowledgeBase']['knowledgeBaseArn'],
            'status': response['knowledgeBase']['status'],
            'name': response['knowledgeBase']['name'],
        })
    except Exception as e:
        return error_response(str(e))

def list_knowledge_bases(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """List all knowledge bases"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.list_knowledge_bases(maxResults=params.get('limit', 100))
        
        knowledge_bases = []
        for kb in response.get('knowledgeBaseSummaries', []):
            knowledge_bases.append({
                'knowledgeBaseId': kb['knowledgeBaseId'],
                'name': kb['name'],
                'description': kb.get('description', ''),
                'status': kb['status'],
                'updatedAt': kb.get('updatedAt').isoformat() if kb.get('updatedAt') else None,
            })
        
        return success_response({
            'knowledgeBases': knowledge_bases,
            'nextToken': response.get('nextToken')
        })
    except Exception as e:
        return error_response(str(e))

def get_knowledge_base(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Get knowledge base details"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.get_knowledge_base(knowledgeBaseId=params['knowledgeBaseId'])
        kb = response['knowledgeBase']
        
        return success_response({
            'knowledgeBaseId': kb['knowledgeBaseId'],
            'knowledgeBaseArn': kb['knowledgeBaseArn'],
            'name': kb['name'],
            'description': kb.get('description', ''),
            'status': kb['status'],
            'roleArn': kb.get('roleArn', ''),
            'createdAt': kb.get('createdAt').isoformat() if kb.get('createdAt') else None,
            'updatedAt': kb.get('updatedAt').isoformat() if kb.get('updatedAt') else None,
        })
    except Exception as e:
        return error_response(str(e))

def delete_knowledge_base(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Delete knowledge base"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.delete_knowledge_base(knowledgeBaseId=params['knowledgeBaseId'])
        
        return success_response({
            'knowledgeBaseId': response['knowledgeBaseId'],
            'status': response['status'],
        })
    except Exception as e:
        return error_response(str(e))

def create_data_source(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Create data source for knowledge base"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.create_data_source(
            knowledgeBaseId=params['knowledgeBaseId'],
            name=params['name'],
            description=params.get('description', ''),
            dataSourceConfiguration={
                'type': 'S3',
                's3Configuration': {
                    'bucketArn': params['bucketArn'],
                    'inclusionPrefixes': params.get('inclusionPrefixes', []),
                }
            }
        )
        
        return success_response({
            'dataSourceId': response['dataSource']['dataSourceId'],
            'status': response['dataSource']['status'],
            'name': response['dataSource']['name'],
        })
    except Exception as e:
        return error_response(str(e))

def start_ingestion_job(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Start ingestion job for data source"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.start_ingestion_job(
            knowledgeBaseId=params['knowledgeBaseId'],
            dataSourceId=params['dataSourceId'],
        )
        
        return success_response({
            'ingestionJobId': response['ingestionJob']['ingestionJobId'],
            'status': response['ingestionJob']['status'],
            'startedAt': response['ingestionJob'].get('startedAt').isoformat() if response['ingestionJob'].get('startedAt') else None,
        })
    except Exception as e:
        return error_response(str(e))

def get_ingestion_job(params: Dict[str, Any], credentials: Dict[str, Any]) -> Dict[str, Any]:
    """Get ingestion job status"""
    client = get_bedrock_client(credentials)
    
    try:
        response = client.get_ingestion_job(
            knowledgeBaseId=params['knowledgeBaseId'],
            dataSourceId=params['dataSourceId'],
            ingestionJobId=params['ingestionJobId'],
        )
        
        job = response['ingestionJob']
        
        return success_response({
            'ingestionJobId': job['ingestionJobId'],
            'status': job['status'],
            'statistics': job.get('statistics', {}),
            'startedAt': job.get('startedAt').isoformat() if job.get('startedAt') else None,
            'updatedAt': job.get('updatedAt').isoformat() if job.get('updatedAt') else None,
        })
    except Exception as e:
        return error_response(str(e))

# Method handlers
HANDLERS = {
    'create_knowledge_base': create_knowledge_base,
    'list_knowledge_bases': list_knowledge_bases,
    'get_knowledge_base': get_knowledge_base,
    'delete_knowledge_base': delete_knowledge_base,
    'create_data_source': create_data_source,
    'start_ingestion_job': start_ingestion_job,
    'get_ingestion_job': get_ingestion_job,
}

if __name__ == '__main__':
    handle_service_request(HANDLERS)
