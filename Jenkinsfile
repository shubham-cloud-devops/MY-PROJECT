
pipeline {
    agent any

    stages {
        stage('Docker Check') {
            steps {
                sh '''
                    docker --version
                    docker compose version
                '''
            }
        }

        stage('Build Images') {
            steps {
                sh '''
                    docker compose build backend frontend
                '''
            }
        }

        stage('Deploy Backend and Frontend') {
            steps {
                sh '''
                    docker compose up -d --no-deps backend frontend
                '''
            }
        }

        stage('Verify Deployment') {
            steps {
                sh '''
                    docker compose ps
                    curl -f http://localhost/
                '''
            }
        }
    }
}

