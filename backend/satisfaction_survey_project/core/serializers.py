from rest_framework import serializers
from .models import (
    User, Owner, QuestionTemplate, TemplateQuestion, 
    Survey, SurveyQuestion, SurveyTask, SurveyInvitation, SurveyResponse, SystemLog, SystemSettings, RolePermission
)


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'password']
    
    def create(self, validated_data):
        password = validated_data.pop('password', None)
        user = User(**validated_data)
        if password:
            user.set_password(password)
        user.save()
        return user
    
    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class RolePermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RolePermission
        fields = ('id', 'role', 'permission', 'is_allowed')
        read_only_fields = ('id',)


class OwnerSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(source='created_by.username', read_only=True, allow_null=True)
    assigned_to_username = serializers.CharField(source='assigned_to.username', read_only=True, allow_null=True)
    
    class Meta:
        model = Owner
        fields = '__all__'  # 这样会包含created_by和assigned_to字段
        extra_kwargs = {
            'created_by': {'write_only': True}
        }


class TemplateQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = TemplateQuestion
        fields = ['id', 'template', 'question_text', 'order', 'is_required', 'placeholder', 'question_type', 'enable_comment', 'star_config', 'choices']


class QuestionTemplateSerializer(serializers.ModelSerializer):
    questions = TemplateQuestionSerializer(many=True, read_only=True)

    class Meta:
        model = QuestionTemplate
        fields = ['id', 'name', 'created_at', 'updated_at', 'questions']


class SurveyQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SurveyQuestion
        fields = '__all__'

class SurveySerializer(serializers.ModelSerializer):
    questions = SurveyQuestionSerializer(many=True, read_only=True)
    source_template_name = serializers.CharField(source='source_template.name', read_only=True, allow_null=True)

    class Meta:
        model = Survey
        fields = ['id', 'name', 'source_template', 'source_template_name', 'created_at', 'questions']


class SurveyInvitationSerializer(serializers.ModelSerializer):
    owner_name = serializers.CharField(source='owner.name', read_only=True)
    owner_phone = serializers.CharField(source='owner.phone', read_only=True)
    owner_room = serializers.CharField(source='owner.room_number_alias', read_only=True)
    task_name = serializers.CharField(source='task.name', read_only=True)
    survey_name = serializers.CharField(source='survey.name', read_only=True)

    class Meta:
        model = SurveyInvitation
        fields = ['id', 'task', 'task_name', 'survey', 'survey_name', 'owner', 'owner_name', 'owner_phone', 'owner_room', 'status', 'answers', 'phone_call_result', 'call_attempts', 'completed_at', 'created_at', 'updated_at']


class SurveyResponseSerializer(serializers.ModelSerializer):
    question_text = serializers.CharField(source='question.question_text', read_only=True)
    question_type = serializers.CharField(source='question.question_type', read_only=True)
    owner_name = serializers.CharField(source='owner.name', read_only=True)
    survey_name = serializers.CharField(source='survey.name', read_only=True)
    
    # 嵌套序列化
    owner = serializers.SerializerMethodField()
    survey = serializers.SerializerMethodField()
    question = serializers.SerializerMethodField()
    invitation = serializers.SerializerMethodField()

    def get_owner(self, obj):
        return {
            'id': obj.owner.id,
            'name': obj.owner.name,
            'phone': obj.owner.phone,
            'room_number_alias': obj.owner.room_number_alias
        }

    def get_survey(self, obj):
        return {
            'id': obj.survey.id,
            'name': obj.survey.name
        }

    def get_question(self, obj):
        return {
            'id': obj.question.id,
            'question_text': obj.question.question_text,
            'question_type': obj.question.question_type,
            'choices': obj.question.choices
        }

    def get_invitation(self, obj):
        return {
            'id': obj.invitation.id,
            'task_id': obj.invitation.task.id,
            'task_name': obj.invitation.task.name
        }

    class Meta:
        model = SurveyResponse
        fields = ['id', 'invitation', 'survey', 'survey_name', 'owner', 'owner_name', 'question', 'question_text', 'question_type', 'answer', 'created_at', 'updated_at']


class SurveyTaskSerializer(serializers.ModelSerializer):
    survey_name = serializers.CharField(source='survey.name', read_only=True)
    assigned_to_username = serializers.CharField(source='assigned_to.username', read_only=True, allow_null=True)
    invitations = SurveyInvitationSerializer(many=True, read_only=True)
    owner_ids = serializers.ListField(
        child=serializers.IntegerField(), write_only=True, required=False
    )

    class Meta:
        model = SurveyTask
        fields = [
            'id', 'name', 'survey', 'survey_name', 'owners', 'owner_ids',
            'assigned_to', 'assigned_to_username', 'start_date', 'end_date', 'status', 'created_at',
            'invitations'
        ]
        read_only_fields = ['owners', 'invitations']

    def create(self, validated_data):
        owner_ids = validated_data.pop('owner_ids', [])
        task = SurveyTask.objects.create(**validated_data)
        if owner_ids:
            invitations = [SurveyInvitation(task=task, survey=task.survey, owner_id=owner_id) for owner_id in owner_ids]
            SurveyInvitation.objects.bulk_create(invitations)
        return task

    def update(self, instance, validated_data):
        owner_ids = validated_data.pop('owner_ids', None)
        
        instance.name = validated_data.get('name', instance.name)
        instance.survey = validated_data.get('survey', instance.survey)
        instance.assigned_to = validated_data.get('assigned_to', instance.assigned_to)
        instance.start_date = validated_data.get('start_date', instance.start_date)
        instance.end_date = validated_data.get('end_date', instance.end_date)
        instance.save()

        if owner_ids is not None:
            instance.invitations.exclude(owner_id__in=owner_ids).delete()
            existing_owner_ids = set(instance.invitations.values_list('owner_id', flat=True))
            new_owner_ids = set(owner_ids) - existing_owner_ids
            if new_owner_ids:
                new_invitations = [SurveyInvitation(task=instance, survey=instance.survey, owner_id=owner_id) for owner_id in new_owner_ids]
                SurveyInvitation.objects.bulk_create(new_invitations)

        return instance


class SystemLogSerializer(serializers.ModelSerializer):
    user = serializers.CharField(source='user.username', read_only=True)
    user_id = serializers.IntegerField(source='user.id', read_only=True, allow_null=True)
    
    class Meta:
        model = SystemLog
        fields = ['id', 'user', 'user_id', 'action_type', 'description', 'owner', 'task', 'survey', 'status', 'ip_address', 'timestamp']


class SystemSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SystemSettings
        fields = ['id', 'setting_key', 'setting_value', 'description', 'created_at', 'updated_at']

