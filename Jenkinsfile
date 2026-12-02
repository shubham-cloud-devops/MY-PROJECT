
pipeline {
    agent any

    stages {
        stage('Docker Check') {
            steps {
                sh 'docker --version'
                sh 'docker compose version'
            }
        }

        stage('Build and Deploy') {
            steps {
                sh '''
                    set -e
                    docker compose up -d --build
                '''
            }
        }

        stage('Verify Deployment') {
            steps {
                sh 'docker compose ps'
                sh 'curl -f http://localhost/'
            }
        }
    }
}

