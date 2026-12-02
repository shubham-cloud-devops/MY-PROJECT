
pipeline {
    agent any

    environment {
        REPO_URL = 'https://github.com/shubham-cloud-devops/MY-PROJECT.git'
        APP_BRANCH = 'main'
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Checking out CartNova source code'
                git branch: "${APP_BRANCH}", url: "${REPO_URL}"
            }
        }

        stage('Docker Check') {
            steps {
                sh 'docker --version'
                sh 'docker compose version'
            }
        }

        stage('Build and Deploy') {
            steps {
                sh '''
                    docker compose up -d --build
                '''
            }
        }

        stage('Verify Containers') {
            steps {
                sh 'docker compose ps'
            }
        }
    }
}

