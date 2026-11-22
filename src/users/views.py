from django.shortcuts import redirect
from django.db import transaction
from django_registration.backends.one_step.views import RegistrationView
from django.utils.timezone import localdate

from users.form import InviteForm
from users.models import InviteToken


class InviteView(RegistrationView):
    form_class = InviteForm

    def dispatch(self, *args, **kwargs):
        try:
            self.tokenObj = InviteToken.objects.get(
                token=kwargs.get("token"), expire=False
            )
        except InviteToken.DoesNotExist:
            return redirect("/inviteNotValid/")
        return super().dispatch(*args, **kwargs)

    def register(self, form):
        with transaction.atomic():
            updated = InviteToken.objects.filter(
                pk=self.tokenObj.pk, expire=False
            ).update(expire=True, date_of_use=localdate())
            if not updated:
                raise InviteToken.DoesNotExist()

            new_user = super().register(form)
            InviteToken.objects.filter(pk=self.tokenObj.pk).update(new_user=new_user)

        return new_user
