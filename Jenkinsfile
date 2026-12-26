pipeline {
  agent {
    label 'docker-linux'
  }

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  environment {
    COMPOSE_DOCKER_CLI_BUILD = '1'
    APP_ENV_FILE = credentials('notepad-compose-env')
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
        sh 'install -m 600 "$APP_ENV_FILE" .env'
      }
    }

    stage('Install Dependencies and Validate') {
      steps {
        sh '''
          set -e
          cd frontend
          npm ci
          npm run lint
          npm run build
          cd ../backend
          npm ci
          npm run build
        '''
      }
    }

    stage('Build Docker Images') {
      steps {
        sh 'docker compose build'
      }
    }

    stage('Deploy Containers') {
      steps {
        sh '''
          set -e
          if [ ! -f .env ]; then
            echo "ERROR: .env is required for deployment. Copy .env.example to .env and set secure credentials."
            exit 1
          fi
          docker compose down --remove-orphans
          docker compose up -d --build
        '''
      }
    }

    stage('Smoke Testing') {
      steps {
        sh '''
          set -e
          chmod +x tests/smoke_test.sh
          set -a
          . ./.env
          set +a
          tests/smoke_test.sh
        '''
      }
    }
  }

  post {
    success {
      echo 'Deployment successful: http://localhost:8081'
    }
    failure {
      sh 'docker compose ps || true; docker compose logs --tail=200 || true'
    }
    always {
      sh 'rm -f .env'
    }
  }
}
