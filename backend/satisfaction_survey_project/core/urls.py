from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    UserViewSet, OwnerViewSet, QuestionTemplateViewSet, TemplateQuestionViewSet,
    SurveyViewSet, SurveyTaskViewSet, SurveyInvitationViewSet, SurveyResponseViewSet, 
    SystemLogViewSet, SystemSettingsViewSet, RolePermissionViewSet
)

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'owners', OwnerViewSet)
router.register(r'questiontemplates', QuestionTemplateViewSet)
router.register(r'templatequestions', TemplateQuestionViewSet)
router.register(r'surveys', SurveyViewSet, basename='survey')
router.register(r'surveytasks', SurveyTaskViewSet, basename='surveytask')
router.register(r'surveyinvitations', SurveyInvitationViewSet, basename='surveyinvitation')
router.register(r'surveyresponses', SurveyResponseViewSet, basename='surveyresponse')
router.register(r'logs', SystemLogViewSet, basename='systemlog')
router.register(r'system-settings', SystemSettingsViewSet, basename='systemsettings')
router.register(r'role-permissions', RolePermissionViewSet, basename='rolepermission')

urlpatterns = [
    path('', include(router.urls)),
]
